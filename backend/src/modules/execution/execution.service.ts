import { ExecutionProvider } from './execution.provider.js';
import { PistonProvider } from './piston.provider.js';
import { ExecutionRequest, ExecutionResult, normalizeExecutionLanguage } from './execution.types.js';
import { logger } from '../../utils/logger.js';

export class ExecutionService {
  private provider: ExecutionProvider;

  constructor() {
    this.provider = new PistonProvider();
  }

  async run(request: ExecutionRequest): Promise<ExecutionResult> {
    request.language = normalizeExecutionLanguage(request.language);

    if (request.code && request.code.includes('\\n') && !request.code.includes('\n')) {
      request.code = request.code.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
    }
    if (request.input) {
      if (request.input.includes('\\n') && !request.input.includes('\n')) {
        request.input = request.input.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
      }
      // Normalize C compound literals: (int[]){1, 2, 3} -> [1, 2, 3]
      request.input = request.input.replace(/\([a-zA-Z_]+\s*\*?\s*\[\]\)\s*\{([^}]*)\}/g, '[$1]');
    }

    if (request.language === 'cpp' || request.language === 'c') {
      const hasMain = /\bint\s+main\b|\bmain\s*\(/.test(request.code);
      if (!hasMain) {
        const generatedCode = this.generateCPlusPlusHarness(request.code, request.problemId);
        if (generatedCode) {
          logger.info(`[ExecutionService] Generated ${request.language.toUpperCase()} test harness for problem ${request.problemId || 'unknown'}:\n${generatedCode}`);
          request.code = generatedCode;
        }
      }
    } else if (request.language === 'python') {
      const hasMain = /\bif\s+__name__\s*==\s*['"]__main__['"]\b/.test(request.code);
      if (!hasMain) {
        const generatedCode = this.generatePythonHarness(request.code, request.problemId);
        if (generatedCode) {
          logger.info(`[ExecutionService] Generated Python test harness for problem ${request.problemId || 'unknown'}:\n${generatedCode}`);
          request.code = generatedCode;
        }
      }
    } else if (request.language === 'java') {
      const hasMain = /\bpublic\s+static\s+void\s+main\b/.test(request.code);
      if (!hasMain) {
        const generatedCode = this.generateJavaHarness(request.code, request.problemId);
        if (generatedCode) {
          logger.info(`[ExecutionService] Generated Java test harness for problem ${request.problemId || 'unknown'}:\n${generatedCode}`);
          request.code = generatedCode;
        }
      }
    }

    return this.provider.execute(request);
  }

  private stripComments(code: string): string {
    return code
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
  }

  private parseParams(paramStr: string): { type: string; name: string }[] {
    if (!paramStr.trim()) return [];
    return paramStr.split(',').map(p => {
      p = p.trim();
      const match = p.match(/^([\s\S]+)\s+(\w+)$/);
      if (match) {
        return {
          type: match[1].trim(),
          name: match[2].trim()
        };
      }
      return { type: p, name: '' };
    });
  }

  private generateCPlusPlusHarness(userCode: string, problemId?: string): string | null {
    const cleanCode = this.stripComments(userCode);
    const classMatch = cleanCode.match(/class\s+Solution\s*\{([\s\S]*?)\};?/);
    const isMember = !!classMatch;
    const searchBody = classMatch ? classMatch[1] : cleanCode;

    const SEEDED_PROBLEM_METHODS: Record<string, string> = {
      'two-sum': 'twoSum',
      'valid-parentheses': 'isValid',
      'binary-search': 'search',
      'koko-eating-bananas': 'minEatingSpeed',
      'number-of-islands': 'numIslands',
    };
    const expectedMethodName = problemId ? SEEDED_PROBLEM_METHODS[problemId] : undefined;

    const methodRegex = /([\w<>,:\s&*]+?)\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
    const CXX_KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'else', 'do']);
    
    let match;
    const candidates: { returnType: string; name: string; paramsStr: string }[] = [];

    while ((match = methodRegex.exec(searchBody)) !== null) {
      const returnType = match[1].trim();
      const name = match[2].trim();
      const paramsStr = match[3].trim();

      if (CXX_KEYWORDS.has(name) || name === 'main') {
        continue;
      }
      if (name === 'Solution' || name === '~Solution') {
        continue;
      }

      candidates.push({ returnType, name, paramsStr });
    }

    let targetMethod: { returnType: string; name: string; paramsStr: string } | null = null;
    if (expectedMethodName) {
      targetMethod = candidates.find(c => c.name === expectedMethodName) || null;
    }
    if (!targetMethod) {
      targetMethod = candidates.find(c => c.name === 'solve') || candidates[0] || null;
    }

    if (!targetMethod) return null;

    const params = this.parseParams(targetMethod.paramsStr);
    const readStatements: string[] = [];
    const paramNames: string[] = [];
    let lastVectorName = '';

    for (let idx = 0; idx < params.length; idx++) {
      const param = params[idx];
      const cleanType = param.type.replace(/const|&/g, '').trim();
      const pName = param.name || `param_${idx}`;
      let readStmt = '';
      if (cleanType === 'vector<vector<int>>') {
        readStmt = `vector<vector<int>> ${pName} = parseVectorVectorInt(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'vector<vector<char>>') {
        readStmt = `vector<vector<char>> ${pName} = parseVectorVectorChar(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'vector<int>') {
        readStmt = `vector<int> ${pName} = parseVectorInt(extractParam(fullInput, "${pName}", ${idx}));`;
        lastVectorName = pName;
      } else if (cleanType === 'vector<long long>') {
        readStmt = `vector<long long> ${pName} = parseVectorLongLong(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'vector<string>') {
        readStmt = `vector<string> ${pName} = parseVectorString(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'int*' || cleanType === 'int *' || cleanType === 'int[]') {
        readStmt = `vector<int> _vec_${pName} = parseVectorInt(extractParam(fullInput, "${pName}", ${idx}));\n    int* ${pName} = _vec_${pName}.data();`;
        lastVectorName = `_vec_${pName}`;
      } else if (cleanType === 'char*' || cleanType === 'char *' || cleanType === 'char[]') {
        readStmt = `string _str_${pName} = parseString(extractParam(fullInput, "${pName}", ${idx}));\n    char* ${pName} = (char*)_str_${pName}.c_str();`;
      } else if (cleanType === 'string') {
        readStmt = `string ${pName} = parseString(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'int') {
        if (lastVectorName && (pName.toLowerCase().includes('size') || pName === 'n')) {
          readStmt = `int ${pName} = parseInt(extractParam(fullInput, "${pName}", ${idx}));\n    if (${pName} == 0 && !${lastVectorName}.empty()) ${pName} = (int)${lastVectorName}.size();`;
        } else {
          readStmt = `int ${pName} = parseInt(extractParam(fullInput, "${pName}", ${idx}));`;
        }
      } else if (cleanType === 'long long') {
        readStmt = `long long ${pName} = parseLongLong(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'double') {
        readStmt = `double ${pName} = parseDouble(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'bool') {
        readStmt = `bool ${pName} = parseBool(extractParam(fullInput, "${pName}", ${idx}));`;
      } else if (cleanType === 'char') {
        readStmt = `char ${pName} = parseChar(extractParam(fullInput, "${pName}", ${idx}));`;
      } else {
        readStmt = `${cleanType} ${pName};\n    // default`;
      }
      readStatements.push(readStmt);
      paramNames.push(pName);
    }

    const isVoid = targetMethod.returnType === 'void';
    const invocationStatement = isVoid
      ? `${isMember ? `solver.${targetMethod.name}` : targetMethod.name}(${paramNames.join(', ')});\n    printResult();`
      : `auto result = ${isMember ? `solver.${targetMethod.name}` : targetMethod.name}(${paramNames.join(', ')});\n    printResult(result);`;

    const harness = `#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <algorithm>
#include <cctype>
#include <map>
#include <unordered_map>
#include <set>
#include <unordered_set>
#include <queue>
#include <stack>
#include <deque>
#include <cmath>
#include <climits>
#include <cstring>
#include <cstdlib>

using namespace std;

// --- STRING TRIMMING ---
static inline string trimStr(const string& s) {
    size_t start = 0;
    while (start < s.size() && isspace((unsigned char)s[start])) start++;
    size_t end = s.size();
    while (end > start && isspace((unsigned char)s[end - 1])) end--;
    return s.substr(start, end - start);
}

// --- EXTRACT PARAMETER (NAMED OR POSITIONAL) ---
static string extractParam(const string& text, const string& name, int posIndex) {
    if (!name.empty()) {
        size_t p = 0;
        while (p < text.size()) {
            size_t found = text.find(name, p);
            if (found == string::npos) break;
            bool leftOk = (found == 0 || (!isalnum((unsigned char)text[found - 1]) && text[found - 1] != '_'));
            size_t after = found + name.size();
            bool rightOk = (after < text.size() && (!isalnum((unsigned char)text[after]) && text[after] != '_'));
            if (leftOk && rightOk) {
                size_t eqPos = text.find('=', after);
                if (eqPos != string::npos) {
                    bool onlySpace = true;
                    for (size_t k = after; k < eqPos; ++k) {
                        if (!isspace((unsigned char)text[k])) { onlySpace = false; break; }
                    }
                    if (onlySpace) {
                        size_t valStart = eqPos + 1;
                        while (valStart < text.size() && isspace((unsigned char)text[valStart])) valStart++;
                        size_t valEnd = valStart;
                        int brackets = 0, braces = 0;
                        bool inQuote = false;
                        char quoteChar = 0;
                        while (valEnd < text.size()) {
                            char c = text[valEnd];
                            if (inQuote) {
                                if (c == quoteChar && (valEnd == 0 || text[valEnd - 1] != '\\\\')) inQuote = false;
                            } else {
                                if (c == '"' || c == '\\'') {
                                    inQuote = true;
                                    quoteChar = c;
                                } else if (c == '[' || c == '(') {
                                    brackets++;
                                } else if (c == ']' || c == ')') {
                                    brackets--;
                                } else if (c == '{') {
                                    braces++;
                                } else if (c == '}') {
                                    braces--;
                                } else if (brackets == 0 && braces == 0) {
                                    if (c == '\\n' || c == ';') break;
                                    if (c == ',') {
                                        size_t nextEq = text.find('=', valEnd);
                                        if (nextEq != string::npos) break;
                                    }
                                }
                            }
                            valEnd++;
                        }
                        string res = text.substr(valStart, valEnd - valStart);
                        return trimStr(res);
                    }
                }
            }
            p = found + 1;
        }
    }

    // Positional fallback
    vector<string> lines;
    {
        string cur;
        for (char c : text) {
            if (c == '\\n') {
                string t = trimStr(cur);
                if (!t.empty()) lines.push_back(t);
                cur.clear();
            } else {
                cur += c;
            }
        }
        string t = trimStr(cur);
        if (!t.empty()) lines.push_back(t);
    }
    if (posIndex >= 0 && posIndex < (int)lines.size()) {
        return lines[posIndex];
    }
    return trimStr(text);
}

// --- PARSING UTILITIES ---
static int parseInt(const string& raw) {
    string s = trimStr(raw);
    size_t i = 0;
    while (i < s.size() && !isdigit((unsigned char)s[i]) && s[i] != '-') i++;
    if (i >= s.size()) return 0;
    try {
        return stoi(s.substr(i));
    } catch (...) {
        return 0;
    }
}

static long long parseLongLong(const string& raw) {
    string s = trimStr(raw);
    size_t i = 0;
    while (i < s.size() && !isdigit((unsigned char)s[i]) && s[i] != '-') i++;
    if (i >= s.size()) return 0;
    try {
        return stoll(s.substr(i));
    } catch (...) {
        return 0;
    }
}

static double parseDouble(const string& raw) {
    string s = trimStr(raw);
    size_t i = 0;
    while (i < s.size() && !isdigit((unsigned char)s[i]) && s[i] != '-' && s[i] != '.') i++;
    if (i >= s.size()) return 0.0;
    try {
        return stod(s.substr(i));
    } catch (...) {
        return 0.0;
    }
}

static bool parseBool(const string& raw) {
    string s = trimStr(raw);
    for (char& c : s) c = tolower((unsigned char)c);
    return (s == "true" || s == "1");
}

static string parseString(const string& raw) {
    string s = trimStr(raw);
    if (s.size() >= 2 && ((s.front() == '"' && s.back() == '"') || (s.front() == '\\'' && s.back() == '\\''))) {
        return s.substr(1, s.size() - 2);
    }
    return s;
}

static char parseChar(const string& raw) {
    string s = parseString(raw);
    return s.empty() ? ' ' : s[0];
}

static vector<int> parseVectorInt(const string& raw) {
    vector<int> res;
    string s = trimStr(raw);
    for (char& c : s) {
        if (c == '{') c = '[';
        else if (c == '}') c = ']';
    }
    size_t start = s.find('[');
    if (start == string::npos) return res;
    size_t end = s.rfind(']');
    if (end == string::npos || end <= start) return res;
    string inner = s.substr(start + 1, end - start - 1);
    stringstream ss(inner);
    string token;
    while (getline(ss, token, ',')) {
        token = trimStr(token);
        if (!token.empty()) {
            try {
                res.push_back(stoi(token));
            } catch (...) {}
        }
    }
    return res;
}

static vector<long long> parseVectorLongLong(const string& raw) {
    vector<long long> res;
    string s = trimStr(raw);
    for (char& c : s) {
        if (c == '{') c = '[';
        else if (c == '}') c = ']';
    }
    size_t start = s.find('[');
    if (start == string::npos) return res;
    size_t end = s.rfind(']');
    if (end == string::npos || end <= start) return res;
    string inner = s.substr(start + 1, end - start - 1);
    stringstream ss(inner);
    string token;
    while (getline(ss, token, ',')) {
        token = trimStr(token);
        if (!token.empty()) {
            try {
                res.push_back(stoll(token));
            } catch (...) {}
        }
    }
    return res;
}

static vector<string> parseVectorString(const string& raw) {
    vector<string> res;
    string s = trimStr(raw);
    size_t start = s.find('[');
    if (start == string::npos) return res;
    size_t end = s.rfind(']');
    if (end == string::npos || end <= start) return res;
    string inner = s.substr(start + 1, end - start - 1);
    bool inQuote = false;
    char quoteChar = 0;
    string cur;
    for (size_t i = 0; i < inner.size(); ++i) {
        char c = inner[i];
        if (inQuote) {
            if (c == quoteChar && (i == 0 || inner[i - 1] != '\\\\')) {
                inQuote = false;
                res.push_back(cur);
                cur.clear();
            } else {
                cur += c;
            }
        } else {
            if (c == '"' || c == '\\'') {
                inQuote = true;
                quoteChar = c;
            } else if (c != ',' && !isspace((unsigned char)c)) {
                cur += c;
            }
        }
    }
    if (!cur.empty()) res.push_back(trimStr(cur));
    return res;
}

static vector<vector<int>> parseVectorVectorInt(const string& raw) {
    vector<vector<int>> res;
    string s = trimStr(raw);
    for (char& c : s) {
        if (c == '{') c = '[';
        else if (c == '}') c = ']';
    }
    size_t i = 0;
    while (i < s.size()) {
        if (s[i] == '[') {
            size_t innerStart = i + 1;
            while (innerStart < s.size() && isspace((unsigned char)s[innerStart])) innerStart++;
            if (innerStart < s.size() && s[innerStart] == '[') {
                i = innerStart;
                continue;
            }
            size_t innerEnd = s.find(']', innerStart);
            if (innerEnd == string::npos) break;
            string inner = s.substr(i, innerEnd - i + 1);
            res.push_back(parseVectorInt(inner));
            i = innerEnd + 1;
        } else {
            i++;
        }
    }
    return res;
}

static vector<vector<char>> parseVectorVectorChar(const string& raw) {
    vector<vector<char>> res;
    string s = trimStr(raw);
    for (char& c : s) {
        if (c == '{') c = '[';
        else if (c == '}') c = ']';
    }
    size_t i = 0;
    while (i < s.size()) {
        if (s[i] == '[') {
            size_t innerStart = i + 1;
            while (innerStart < s.size() && isspace((unsigned char)s[innerStart])) innerStart++;
            if (innerStart < s.size() && s[innerStart] == '[') {
                i = innerStart;
                continue;
            }
            size_t innerEnd = s.find(']', innerStart);
            if (innerEnd == string::npos) break;
            string inner = s.substr(innerStart, innerEnd - innerStart);
            vector<char> row;
            for (char c : inner) {
                if (c != ',' && c != '"' && c != '\\'' && !isspace((unsigned char)c)) {
                    row.push_back(c);
                }
            }
            res.push_back(row);
            i = innerEnd + 1;
        } else {
            i++;
        }
    }
    return res;
}

// --- PRINTING UTILITIES ---
static void printResult(int val) { cout << val << "\\n"; }
static void printResult(long long val) { cout << val << "\\n"; }
static void printResult(double val) { cout << val << "\\n"; }
static void printResult(bool val) { cout << (val ? "true" : "false") << "\\n"; }
static void printResult(char val) { cout << val << "\\n"; }
static void printResult(const string& val) { cout << val << "\\n"; }

static void printResult(const vector<int>& val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << val[i] << (i + 1 < val.size() ? ", " : "");
    }
    cout << "]\\n";
}

static void printResult(const vector<long long>& val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << val[i] << (i + 1 < val.size() ? ", " : "");
    }
    cout << "]\\n";
}

static void printResult(const vector<string>& val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << "\\"" << val[i] << "\\"" << (i + 1 < val.size() ? ", " : "");
    }
    cout << "]\\n";
}

static void printResult(const vector<vector<int>>& val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << "[";
        for (size_t j = 0; j < val[i].size(); j++) {
            cout << val[i][j] << (j + 1 < val[i].size() ? ", " : "");
        }
        cout << "]" << (i + 1 < val.size() ? ", " : "");
    }
    cout << "]\\n";
}

static void printResult(const vector<vector<char>>& val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << "[";
        for (size_t j = 0; j < val[i].size(); j++) {
            cout << "\\"" << val[i][j] << "\\"" << (j + 1 < val[i].size() ? ", " : "");
        }
        cout << "]" << (i + 1 < val.size() ? ", " : "");
    }
    cout << "]\\n";
}

static void printResult() {
    cout << "void\\n";
}

// --- USER CODE ---
${userCode}

// --- MAIN FUNCTION ---
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    string fullInput;
    {
        string line;
        while (getline(cin, line)) {
            fullInput += line + "\\n";
        }
    }
    // Read parameters
    ${readStatements.join('\n    ')}
    // Invoke method
    ${isMember ? 'Solution solver;\n    ' : ''}${invocationStatement}
    return 0;
}
`;

    return harness;
  }

  private generateCHarness(userCode: string, problemId?: string): string | null {
    const SEEDED_PROBLEM_METHODS: Record<string, string> = {
      'two-sum': 'twoSum',
      'valid-parentheses': 'isValid',
      'binary-search': 'search',
      'koko-eating-bananas': 'minEatingSpeed',
      'number-of-islands': 'numIslands',
    };
    const expectedMethodName = problemId ? SEEDED_PROBLEM_METHODS[problemId] : undefined;
    if (!expectedMethodName) {
      return this.generateCPlusPlusHarness(userCode, problemId);
    }

    const isSnakeCase = userCode.includes('two_sum') || 
                        userCode.includes('is_valid') || 
                        userCode.includes('min_eating_speed') || 
                        userCode.includes('num_islands');

    let prototype = '';
    let readStatements = '';
    let callStatement = '';
    let cleanupStatements = '';

    if (problemId === 'two-sum') {
      const funcName = isSnakeCase ? 'two_sum' : 'twoSum';
      prototype = `int* ${funcName}(int* nums, int numsSize, int target, int* returnSize);`;
      readStatements = `
    int numsSize = 0;
    int* nums = readVectorInt(&numsSize);
    int target = readInt();`;
      callStatement = `
    int returnSize = 0;
    int* res = ${funcName}(nums, numsSize, target, &returnSize);
    printResultIntArray(res, returnSize);
    if (res) free(res);`;
      cleanupStatements = `
    if (nums) free(nums);`;
    } else if (problemId === 'valid-parentheses') {
      const funcName = isSnakeCase ? 'is_valid' : 'isValid';
      prototype = `bool ${funcName}(char* s);`;
      readStatements = `
    char* s = readString();`;
      callStatement = `
    bool res = ${funcName}(s);
    printResultBool(res);`;
      cleanupStatements = `
    if (s) free(s);`;
    } else if (problemId === 'binary-search') {
      prototype = `int search(int* nums, int numsSize, int target);`;
      readStatements = `
    int numsSize = 0;
    int* nums = readVectorInt(&numsSize);
    int target = readInt();`;
      callStatement = `
    int res = search(nums, numsSize, target);
    printResultInt(res);`;
      cleanupStatements = `
    if (nums) free(nums);`;
    } else if (problemId === 'koko-eating-bananas') {
      const funcName = isSnakeCase ? 'min_eating_speed' : 'minEatingSpeed';
      prototype = `int ${funcName}(int* piles, int pilesSize, int h);`;
      readStatements = `
    int pilesSize = 0;
    int* piles = readVectorInt(&pilesSize);
    int h = readInt();`;
      callStatement = `
    int res = ${funcName}(piles, pilesSize, h);
    printResultInt(res);`;
      cleanupStatements = `
    if (piles) free(piles);`;
    } else if (problemId === 'number-of-islands') {
      const funcName = isSnakeCase ? 'num_islands' : 'numIslands';
      prototype = `int ${funcName}(char** grid, int gridSize, int* gridColSize);`;
      readStatements = `
    int gridSize = 0;
    int* gridColSize = NULL;
    char** grid = readVectorVectorChar(&gridSize, &gridColSize);`;
      callStatement = `
    int res = ${funcName}(grid, gridSize, gridColSize);
    printResultInt(res);`;
      cleanupStatements = `
    if (grid) {
        for (int i = 0; i < gridSize; i++) {
            if (grid[i]) free(grid[i]);
        }
        free(grid);
    }
    if (gridColSize) free(gridColSize);`;
    }

    return `#include <stdio.h>
#include <ctype.h>
#include <stdbool.h>
#include <stdlib.h>
#include <string.h>

// --- PARSING UTILITIES ---
int readInt() {
    int c;
    while ((c = getchar()) != EOF && !isdigit(c) && c != '-');
    if (c == EOF) return 0;
    ungetc(c, stdin);
    int val;
    if (scanf("%d", &val) != 1) return 0;
    return val;
}

char* readString() {
    int c;
    while ((c = getchar()) != EOF && c != '"' && c != '\\\\');
    if (c == EOF) return NULL;
    int limit = c;
    int cap = 100, len = 0;
    char* res = malloc(cap);
    while ((c = getchar()) != EOF && c != limit) {
        if (len + 1 >= cap) {
            cap *= 2;
            res = realloc(res, cap);
        }
        res[len++] = c;
    }
    res[len] = '\\0';
    return res;
}

int* readVectorInt(int* size) {
    int c;
    while ((c = getchar()) != EOF && c != '[');
    if (c == EOF) { *size = 0; return NULL; }
    int cap = 16, len = 0;
    int* res = malloc(cap * sizeof(int));
    while (1) {
        while ((c = getchar()) != EOF && (c == ' ' || c == ',' || c == '\\r' || c == '\\n' || c == '\\t'));
        if (c == ']') break;
        if (c == EOF) break;
        ungetc(c, stdin);
        int val;
        if (scanf("%d", &val) == 1) {
            if (len >= cap) {
                cap *= 2;
                res = realloc(res, cap * sizeof(int));
            }
            res[len++] = val;
        }
    }
    *size = len;
    return res;
}

char** readVectorVectorChar(int* gridSize, int** gridColSize) {
    int c;
    while ((c = getchar()) != EOF && c != '[');
    if (c == EOF) { *gridSize = 0; return NULL; }
    int cap = 16, len = 0;
    char** res = malloc(cap * sizeof(char*));
    int* colSizes = malloc(cap * sizeof(int));
    while (1) {
        while ((c = getchar()) != EOF && (c == ' ' || c == ',' || c == '\\r' || c == '\\n' || c == '\\t'));
        if (c == ']') break;
        if (c == EOF) break;
        if (c == '[') {
            int rowCap = 16, rowLen = 0;
            char* row = malloc(rowCap * sizeof(char));
            while (1) {
                while ((c = getchar()) != EOF && (c == ' ' || c == ',' || c == '\\r' || c == '\\n' || c == '\\t'));
                if (c == ']') break;
                if (c == EOF) break;
                if (c == '"' || c == '\\'');
                    int limit = c;
                    int val = getchar();
                    if (val != EOF && val != limit) {
                        if (rowLen >= rowCap) {
                            rowCap *= 2;
                            row = realloc(row, rowCap * sizeof(char));
                        }
                        row[rowLen++] = val;
                        getchar();
                    }
                }
            }
            if (len >= cap) {
                cap *= 2;
                res = realloc(res, cap * sizeof(char*));
                colSizes = realloc(colSizes, cap * sizeof(int));
            }
            res[len] = row;
            colSizes[len] = rowLen;
            len++;
        }
    }
    *gridSize = len;
    *gridColSize = colSizes;
    return res;
}

// --- PRINTING UTILITIES ---
void printResultInt(int val) {
    printf("%d\\n", val);
}

void printResultBool(bool val) {
    printf("%s\\n", val ? "true" : "false");
}

void printResultIntArray(int* arr, int size) {
    printf("[");
    for (int i = 0; i < size; i++) {
        printf("%d", arr[i]);
        if (i + 1 < size) printf(", ");
    }
    printf("]\\n");
}

// --- USER METHOD PROTOTYPE ---
${prototype}

// --- MAIN FUNCTION ---
int main() {
    ${readStatements}
    ${callStatement}
    ${cleanupStatements}
    return 0;
}

// --- USER CODE ---
${userCode}
`;
  }

  private generatePythonHarness(userCode: string, problemId?: string): string | null {
    const SEEDED_PROBLEM_METHODS: Record<string, string> = {
      'two-sum': 'twoSum',
      'valid-parentheses': 'isValid',
      'binary-search': 'search',
      'koko-eating-bananas': 'minEatingSpeed',
      'number-of-islands': 'numIslands',
    };
    const expectedMethodName = problemId ? SEEDED_PROBLEM_METHODS[problemId] : undefined;
    const hasExpectedMethod = expectedMethodName && (
      userCode.includes(`def ${expectedMethodName}`) ||
      userCode.includes(expectedMethodName)
    );

    if (!hasExpectedMethod) {
      return `${userCode}

# --- ENHANCED DYNAMIC RUNNER HARNESS ---
import sys
import re
import ast
import json

def parse_inputs(text):
    text = text.strip()
    if not text:
        return {}, []
    
    # 1. Try JSON dict or list
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            return data, list(data.values())
        if isinstance(data, list):
            return {}, data
    except Exception:
        pass

    # Normalize C compound literals like (int[]){1, 2, 3} -> [1, 2, 3]
    normalized_text = re.sub(r'\\([a-zA-Z_]+\\s*\\*?\\s*\\[\\]\\)\\s*\\{([^}]*)\\}', r'[\\1]', text)

    # 2. Look for assignments: var = value
    matches = list(re.finditer(r'(?:^|[\\n;,])\\s*([a-zA-Z_]\\w*)\\s*=\\s*', normalized_text))
    if matches:
        kwargs = {}
        for i, m in enumerate(matches):
            name = m.group(1)
            val_start = m.end()
            val_end = matches[i + 1].start() if i + 1 < len(matches) else len(normalized_text)
            val_str = normalized_text[val_start:val_end].strip()
            val_str = re.sub(r'[,;\\s]+$', '', val_str).strip()
            
            lower_v = val_str.lower()
            if lower_v == 'true':
                kwargs[name] = True
            elif lower_v == 'false':
                kwargs[name] = False
            elif lower_v in ('null', 'none', 'nullptr', 'nil'):
                kwargs[name] = None
            else:
                try:
                    kwargs[name] = ast.literal_eval(val_str)
                except Exception:
                    kwargs[name] = val_str
        return kwargs, list(kwargs.values())

    # 3. Positional values (lines or comma separated)
    pos_args = []
    lines = [l.strip() for l in normalized_text.split('\\n') if l.strip()]
    if len(lines) > 1:
        for l in lines:
            try:
                pos_args.append(ast.literal_eval(l))
            except Exception:
                pos_args.append(l)
        return {}, pos_args
    else:
        try:
            evaluated = ast.literal_eval(f"({normalized_text})")
            if isinstance(evaluated, tuple):
                pos_args = list(evaluated)
            else:
                pos_args = [evaluated]
            return {}, pos_args
        except Exception:
            return {}, [normalized_text]

def print_result(res):
    if isinstance(res, bool):
        print("true" if res else "false")
    elif isinstance(res, str):
        print(res)
    elif res is None:
        print("void")
    else:
        print(json.dumps(res))

def main():
    text = sys.stdin.read().strip()
    kwargs, pos_args = parse_inputs(text)

    solver = None
    if 'Solution' in globals():
        try:
            solver = globals()['Solution']()
        except Exception:
            pass

    func = None
    if solver:
        methods = [attr for attr in dir(solver) if not attr.startswith('_') and callable(getattr(solver, attr))]
        if '${expectedMethodName || ''}' and '${expectedMethodName || ''}' in methods:
            func = getattr(solver, '${expectedMethodName || ''}')
        elif 'solve' in methods:
            func = getattr(solver, 'solve')
        elif methods:
            func = getattr(solver, methods[0])
    if not func:
        funcs = [
            obj for name, obj in globals().items()
            if callable(obj) and not name.startswith('_')
            and name not in ('main', 'print_result', 'parse_inputs', 'sys', 're', 'ast', 'json')
        ]
        if funcs:
            func = funcs[0]

    if not func:
        print("void")
        return

    # Try kwargs first, then positional args
    res = None
    called = False
    if kwargs:
        try:
            res = func(**kwargs)
            called = True
        except TypeError:
            pass
    if not called and pos_args:
        try:
            res = func(*pos_args)
            called = True
        except TypeError:
            pass
    if not called and kwargs:
        try:
            res = func(*list(kwargs.values()))
            called = True
        except TypeError as e:
            raise e

    print_result(res)

if __name__ == "__main__":
    main()
`;
    }

    return `${userCode}

# --- RUNNER HARNESS ---
import sys
import re
import ast
import json

def parse_val(text, name):
    match = re.search(r'\\b' + name + r'\\s*=\\s*', text)
    if not match:
        return None
    start = match.end()
    brackets = 0
    end = start
    while end < len(text):
        char = text[end]
        if char == '[':
            brackets += 1
        elif char == ']':
            brackets -= 1
        elif char == ',' and brackets == 0:
            break
        end += 1
    val_str = text[start:end].strip()
    return ast.literal_eval(val_str)

def print_result(res):
    if isinstance(res, bool):
        print("true" if res else "false")
    elif isinstance(res, str):
        print(f'"{res}"')
    elif res is None:
        print("void")
    else:
        print(json.dumps(res))

def main():
    text = sys.stdin.read().strip()
    problem_id = "${problemId}"
    
    solver = None
    if 'Solution' in globals():
        try:
            solver = globals()['Solution']()
        except:
            pass
            
    def invoke(method_name, *args):
        names_to_try = [method_name]
        snake = re.sub(r'(?<!^)(?=[A-Z])', '_', method_name).lower()
        if snake not in names_to_try:
            names_to_try.append(snake)
        camel = "".join(x.capitalize() or "_" for x in method_name.split("_"))
        camel = camel[0].lower() + camel[1:] if camel else ""
        if camel not in names_to_try:
            names_to_try.append(camel)
            
        for name in names_to_try:
            if solver and hasattr(solver, name):
                return getattr(solver, name)(*args)
            if name in globals():
                return globals()[name](*args)
        raise AttributeError(f"Could not find function/method for {method_name}")

    if problem_id == "two-sum":
        nums = parse_val(text, "nums")
        target = parse_val(text, "target")
        res = invoke("twoSum", nums, target)
        print_result(res)
    elif problem_id == "valid-parentheses":
        s = parse_val(text, "s")
        res = invoke("isValid", s)
        print_result(res)
    elif problem_id == "binary-search":
        nums = parse_val(text, "nums")
        target = parse_val(text, "target")
        res = invoke("search", nums, target)
        print_result(res)
    elif problem_id == "koko-eating-bananas":
        piles = parse_val(text, "piles")
        h = parse_val(text, "h")
        res = invoke("minEatingSpeed", piles, h)
        print_result(res)
    elif problem_id == "number-of-islands":
        grid = parse_val(text, "grid")
        res = invoke("numIslands", grid)
        print_result(res)

if __name__ == "__main__":
    main()
`;
  }

  private generateJavaHarness(userCode: string, problemId?: string): string | null {
    const SEEDED_PROBLEM_METHODS: Record<string, string> = {
      'two-sum': 'twoSum',
      'valid-parentheses': 'isValid',
      'binary-search': 'search',
      'koko-eating-bananas': 'minEatingSpeed',
      'number-of-islands': 'numIslands',
    };
    const expectedMethodName = problemId ? SEEDED_PROBLEM_METHODS[problemId] : undefined;
    const hasExpectedMethod = expectedMethodName && userCode.includes(expectedMethodName);

    const cleanedUserCode = userCode.replace(/\bpublic\s+class\s+Solution\b/g, 'class Solution');

    // Extract imports from user's code
    const importRegex = /^\s*import\s+[^;]+;/gm;
    const userImports: string[] = [];
    let match;
    while ((match = importRegex.exec(cleanedUserCode)) !== null) {
      userImports.push(match[0].trim());
    }
    const userCodeWithoutImports = cleanedUserCode.replace(importRegex, '').trim();

    let invocationStatement = '';
    if (hasExpectedMethod) {
      if (problemId === 'two-sum') {
        invocationStatement = `
          int[] nums = parseVectorInt(input, "nums");
          int target = parseInt(input, "target");
          int[] result = solver.twoSum(nums, target);
          printResult(result);`;
      } else if (problemId === 'valid-parentheses') {
        invocationStatement = `
          String s = parseString(input, "s");
          boolean result = solver.isValid(s);
          printResult(result);`;
      } else if (problemId === 'binary-search') {
        invocationStatement = `
          int[] nums = parseVectorInt(input, "nums");
          int target = parseInt(input, "target");
          int result = solver.search(nums, target);
          printResult(result);`;
      } else if (problemId === 'koko-eating-bananas') {
        invocationStatement = `
          int[] piles = parseVectorInt(input, "piles");
          int h = parseInt(input, "h");
          int result = solver.minEatingSpeed(piles, h);
          printResult(result);`;
      } else if (problemId === 'number-of-islands') {
        invocationStatement = `
          char[][] grid = parseVectorVectorChar(input, "grid");
          int result = solver.numIslands(grid);
          printResult(result);`;
      }
    } else {
      // Dynamic Java parser fallback
      const cleanCode = this.stripComments(userCodeWithoutImports);
      const classMatch = cleanCode.match(/class\s+Solution\s*\{([\s\S]*?)\}/);
      let targetMethodName = '';
      let targetReturnType = '';
      let targetParamsStr = '';

      if (classMatch) {
        const classBody = classMatch[1];
        const methodRegex = /(?:public|protected|private|static|\s)+([\w<>[\]]+)\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
        let mMatch;
        while ((mMatch = methodRegex.exec(classBody)) !== null) {
          const returnType = mMatch[1].trim();
          const name = mMatch[2].trim();
          const paramsStr = mMatch[3].trim();
          if (name !== 'Solution' && !['if', 'for', 'while', 'switch', 'catch'].includes(name)) {
            targetMethodName = name;
            targetReturnType = returnType;
            targetParamsStr = paramsStr;
            break;
          }
        }
      }

      if (targetMethodName) {
        const params = this.parseParams(targetParamsStr);
        const readStatements: string[] = [];
        const paramNames: string[] = [];
        for (const param of params) {
          const cleanType = param.type.trim();
          let readStmt = '';
          if (cleanType === 'int[][]') {
            readStmt = `int[][] ${param.name} = parseVectorVectorInt(input, "${param.name}");`;
          } else if (cleanType === 'char[][]') {
            readStmt = `char[][] ${param.name} = parseVectorVectorChar(input, "${param.name}");`;
          } else if (cleanType === 'int[]') {
            readStmt = `int[] ${param.name} = parseVectorInt(input, "${param.name}");`;
          } else if (cleanType === 'String') {
            readStmt = `String ${param.name} = parseString(input, "${param.name}");`;
          } else if (cleanType === 'int') {
            readStmt = `int ${param.name} = parseInt(input, "${param.name}");`;
          } else if (cleanType === 'long') {
            readStmt = `long ${param.name} = parseLong(input, "${param.name}");`;
          } else if (cleanType === 'double') {
            readStmt = `double ${param.name} = parseDouble(input, "${param.name}");`;
          } else if (cleanType === 'boolean') {
            readStmt = `boolean ${param.name} = parseBoolean(input, "${param.name}");`;
          } else {
            readStmt = `${cleanType} ${param.name} = null;`;
          }
          readStatements.push(readStmt);
          paramNames.push(param.name);
        }
        const isVoid = targetReturnType === 'void';
        invocationStatement = `
          ${readStatements.join('\n          ')}
          ${isVoid ? '' : targetReturnType + ' result = '}solver.${targetMethodName}(${paramNames.join(', ')});
          printResult(${isVoid ? '' : 'result'});`;
      }
    }

    const allImports = [
      'import java.util.*;',
      'import java.io.*;',
      'import java.math.*;',
      ...userImports
    ].join('\n');

    return `${allImports}

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            sb.append(line).append("\\n");
        }
        String input = sb.toString().trim();

        Solution solver = new Solution();
        ${invocationStatement}
    }

    // --- PARSING UTILITIES ---
    private static int parseInt(String text, String name) {
        String valStr = parseVarString(text, name);
        return Integer.parseInt(valStr);
    }

    private static long parseLong(String text, String name) {
        String valStr = parseVarString(text, name);
        return Long.parseLong(valStr);
    }

    private static double parseDouble(String text, String name) {
        String valStr = parseVarString(text, name);
        return Double.parseDouble(valStr);
    }

    private static String parseString(String text, String name) {
        String valStr = parseVarString(text, name);
        if (valStr.startsWith("\\"") && valStr.endsWith("\\"")) {
            return valStr.substring(1, valStr.length() - 1);
        }
        if (valStr.startsWith("'") && valStr.endsWith("'")) {
            return valStr.substring(1, valStr.length() - 1);
        }
        return valStr;
    }

    private static int[] parseVectorInt(String text, String name) {
        String valStr = parseVarString(text, name);
        valStr = valStr.trim();
        if (valStr.startsWith("[")) valStr = valStr.substring(1);
        if (valStr.endsWith("]")) valStr = valStr.substring(0, valStr.length() - 1);
        valStr = valStr.trim();
        if (valStr.isEmpty()) return new int[0];
        String[] parts = valStr.split(",");
        int[] res = new int[parts.length];
        for (int i = 0; i < parts.length; i++) {
            res[i] = Integer.parseInt(parts[i].trim());
        }
        return res;
    }

    private static char[][] parseVectorVectorChar(String text, String name) {
        String valStr = parseVarString(text, name);
        valStr = valStr.trim();
        if (valStr.startsWith("[")) valStr = valStr.substring(1);
        if (valStr.endsWith("]")) valStr = valStr.substring(0, valStr.length() - 1);
        valStr = valStr.trim();
        
        List<char[]> list = new ArrayList<>();
        int i = 0;
        while (i < valStr.length()) {
            if (valStr.charAt(i) == '[') {
                int start = i + 1;
                int end = valStr.indexOf(']', start);
                if (end == -1) break;
                String rowStr = valStr.substring(start, end);
                String[] parts = rowStr.split(",");
                char[] row = new char[parts.length];
                for (int j = 0; j < parts.length; j++) {
                    String s = parts[j].trim();
                    if (s.startsWith("\\"") && s.endsWith("\\"")) s = s.substring(1, s.length() - 1);
                    if (s.startsWith("'") && s.endsWith("'")) s = s.substring(1, s.length() - 1);
                    row[j] = s.isEmpty() ? ' ' : s.charAt(0);
                }
                list.add(row);
                i = end + 1;
            } else {
                i++;
            }
        }
        return list.toArray(new char[0][]);
    }

    private static boolean parseBoolean(String text, String name) {
        String valStr = parseVarString(text, name);
        return Boolean.parseBoolean(valStr) || valStr.equals("1") || valStr.equalsIgnoreCase("true");
    }

    private static int[][] parseVectorVectorInt(String text, String name) {
        String valStr = parseVarString(text, name);
        valStr = valStr.trim();
        if (valStr.startsWith("[")) valStr = valStr.substring(1);
        if (valStr.endsWith("]")) valStr = valStr.substring(0, valStr.length() - 1);
        valStr = valStr.trim();
        
        List<int[]> list = new ArrayList<>();
        int i = 0;
        while (i < valStr.length()) {
            if (valStr.charAt(i) == '[') {
                int start = i + 1;
                int end = valStr.indexOf(']', start);
                if (end == -1) break;
                String rowStr = valStr.substring(start, end);
                String[] parts = rowStr.split(",");
                int[] row = new int[parts.length];
                for (int j = 0; j < parts.length; j++) {
                    row[j] = Integer.parseInt(parts[j].trim());
                }
                list.add(row);
                i = end + 1;
            } else {
                i++;
            }
        }
        return list.toArray(new int[0][]);
    }

    private static String parseVarString(String text, String name) {
        int idx = text.indexOf(name + "=");
        if (idx == -1) {
            idx = text.indexOf(name + " =");
        }
        if (idx == -1) {
            String[] lines = text.split("\n");
            for (String line : lines) {
                line = line.trim();
                if (!line.isEmpty() && !line.contains("=")) {
                    return line;
                }
            }
            return text.trim();
        }
        int start = text.indexOf('=', idx) + 1;
        int brackets = 0;
        int end = start;
        while (end < text.length()) {
            char c = text.charAt(end);
            if (c == '[') brackets++;
            else if (c == ']') brackets--;
            else if (c == ',' && brackets == 0) break;
            end++;
        }
        return text.substring(start, end).trim();
    }

    // --- PRINTING UTILITIES ---
    private static void printResult(int val) {
        System.out.println(val);
    }

    private static void printResult(long val) {
        System.out.println(val);
    }

    private static void printResult(double val) {
        System.out.println(val);
    }

    private static void printResult(boolean val) {
        System.out.println(val ? "true" : "false");
    }

    private static void printResult(String val) {
        System.out.println(val);
    }

    private static void printResult(char val) {
        System.out.println(val);
    }

    private static void printResult(int[] val) {
        System.out.print("[");
        for (int i = 0; i < val.length; i++) {
            System.out.print(val[i]);
            if (i + 1 < val.length) System.out.print(", ");
        }
        System.out.println("]");
    }

    private static void printResult(int[][] val) {
        System.out.print("[");
        for (int i = 0; i < val.length; i++) {
            System.out.print("[");
            for (int j = 0; j < val[i].length; j++) {
                System.out.print(val[i][j]);
                if (j + 1 < val[i].length) System.out.print(", ");
            }
            System.out.print("]");
            if (i + 1 < val.length) System.out.print(", ");
        }
        System.out.println("]");
    }

    private static void printResult(char[][] val) {
        System.out.print("[");
        for (int i = 0; i < val.length; i++) {
            System.out.print("[");
            for (int j = 0; j < val[i].length; j++) {
                System.out.print("\"" + val[i][j] + "\"");
                if (j + 1 < val[i].length) System.out.print(", ");
            }
            System.out.print("]");
            if (i + 1 < val.length) System.out.print(", ");
        }
        System.out.println("]");
    }
}

${userCodeWithoutImports}
`;
  }
}

export const executionService = new ExecutionService();

