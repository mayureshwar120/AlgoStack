import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, ExternalLink } from 'lucide-react';
import { ProblemUrlInput } from '../components/ProblemUrlInput';
import { ImportCodeEditor } from '../components/ImportCodeEditor';
import { NotesArea } from '../components/NotesArea';
import { ImportActionBar } from '../components/ImportActionBar';
import { ConflictModal } from '../components/ConflictModal';
import { extractSlugFromUrl, detectLanguage, validateLeetCodeUrl } from '../utils/importUtils';
import { storageService } from '../../../services/storageService';
import { problemService } from '../../../services/problemService';
import { solutionService } from '../../../services/solutionService';
import type { Problem, ProblemImport } from '../../../types/domain';
import '../styles/import.css';

const IMPORTS_KEY = 'recallhub_imports';

export function ImportPage() {
  const [url, setUrl] = useState('');
  const [code, setCode] = useState('');
  const [notes, setNotes] = useState('');
  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [importedSlug, setImportedSlug] = useState('');
  const [importedSolutionId, setImportedSolutionId] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');

  const urlError = url && !validateLeetCodeUrl(url) ? 'Please enter a valid LeetCode problem URL' : '';
  const isReady = url.trim() !== '' && code.trim() !== '' && !urlError;
  const detectedSlug = extractSlugFromUrl(url);
  const detectedLanguage = code.trim() ? detectLanguage(code) : 'Unknown';
  const previewTitle = detectedSlug
    ? detectedSlug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    : 'Waiting for a valid LeetCode URL';

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all fields?')) {
      setUrl('');
      setCode('');
      setNotes('');
    }
  };

  const checkConflict = async () => {
    const slug = extractSlugFromUrl(url);
    if (!slug) return false;

    // Check in imports
    const imports = storageService.getItem<ProblemImport[]>(IMPORTS_KEY, []);
    const existingImport = imports.find(imp => imp.slug === slug);
    
    // Check in vault
    const vaultProblem = await problemService.getProblem(slug);

    return !!existingImport || !!vaultProblem;
  };

  const performImport = async (mode: 'new' | 'update' | 'duplicate' = 'new') => {
    const slug = extractSlugFromUrl(url);
    if (!slug) {
      setImportError('Please enter a valid LeetCode problem URL before importing.');
      return;
    }

    const language = detectLanguage(code);
    const now = new Date().toISOString();
    const title = slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

    setIsImporting(true);
    setImportError('');

    try {
      const res = await problemService.importProblem({
        url,
        slug,
        title,
        language,
        code,
        notes,
        tags: [],
        difficulty: 'Medium',
        status: 'Imported',
      });

      const imports = storageService.getItem<ProblemImport[]>(IMPORTS_KEY, []);
      let newImport: ProblemImport;

      if (mode === 'update') {
        const existing = imports.find(imp => imp.slug === slug);
        if (existing) {
          newImport = {
            ...existing,
            code,
            notes,
            language,
            lastEdited: now,
            version: existing.version + 1,
            status: 'Imported'
          };
          storageService.setItem(IMPORTS_KEY, imports.map(imp => imp.id === existing.id ? newImport : imp));
        } else {
          newImport = createNewImport(slug, language, now);
          storageService.setItem(IMPORTS_KEY, [newImport, ...imports]);
        }
      } else {
        newImport = createNewImport(slug, language, now);
        storageService.setItem(IMPORTS_KEY, [newImport, ...imports]);
      }

      // Keep the existing local vault experience in sync after the backend accepts the import.
      const localSol = await createVaultEntry(newImport).catch(() => undefined);

      setImportedSolutionId(res?.solutionId || localSol?.id || slug);
      setImportedSlug(slug);
      setShowToast(true);
      setIsConflictModalOpen(false);
      setTimeout(() => setShowToast(false), 5000);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Import failed. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  const createVaultEntry = async (importData: ProblemImport) => {
    const patternName = detectPatternFromImport(importData);
    const problem: Problem = {
      id: importData.slug,
      slug: importData.slug,
      title: importData.title,
      difficulty: 'Medium',
      tags: [],
      status: 'Draft',
      acceptanceRate: 50,
      description: 'Imported from LeetCode. Awaiting AI generation for full problem details.',
      constraints: [],
      relatedProblemIds: [],
      sourceUrl: importData.url
    };

    // Save problem
    await problemService.upsertProblem(problem);

    // Save solution
    const sol = await solutionService.saveSolution({
      problemId: problem.id,
      sourceCode: importData.code,
      language: importData.language,
      submissionDate: importData.importedAt,
      importedFromLeetcode: true
    });

    // Save notes if any
    if (importData.notes) {
      await problemService.saveNote(problem.id, 'personal', importData.notes);
    }

    // Create a complete intelligence object to satisfy KnowledgeVaultView
    await problemService.upsertIntelligence({
      problemId: problem.id,
      generatedBy: 'seed',
      generatedAt: importData.importedAt,
      cacheKey: `${problem.slug}:v2`,
      stale: true,
      coreIdea: {
        mainPattern: patternName,
        intuition: 'This imported solution is ready for the AI analysis pass. Until then, use your code and notes as the source of truth.',
        keyInsight: 'The accepted solution has been captured; the next step is turning it into reusable logic, mistakes, and recall prompts.'
      },
      solutionHub: [
        {
          label: 'Brute Force',
          approach: 'Initial imported approach. Full analysis pending.',
          steps: ['Review the imported code.', 'Identify core logic.', 'Analyze complexity.'],
          timeComplexity: 'Pending',
          spaceComplexity: 'Pending'
        },
        {
          label: 'Optimal',
          approach: 'The solution was marked as accepted on LeetCode.',
          steps: ['Verify correctness.', 'Compare with known patterns.'],
          timeComplexity: 'Pending',
          spaceComplexity: 'Pending'
        }
      ],
      commonMistakes: ['AI analysis will identify potential pitfalls here.'],
      interviewTips: ['Talk through the logic of your solution during interviews.'],
      youtubeVideos: buildDraftVideos(importData),
      similarQuestions: buildDraftSimilarQuestions(importData, patternName)
    });

    return sol;
  };

  const createNewImport = (slug: string, language: string, now: string): ProblemImport => ({
    id: crypto.randomUUID(),
    url,
    slug,
    title: slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
    language,
    code,
    notes,
    tags: [],
    difficulty: 'Unknown',
    importedAt: now,
    lastEdited: now,
    version: 1,
    status: 'Imported'
  });

  const detectPatternFromImport = (importData: ProblemImport) => {
    const lowerCode = importData.code.toLowerCase();
    const lowerTitle = importData.title.toLowerCase();
    if (lowerCode.includes('map') || lowerCode.includes('unordered_map') || lowerTitle.includes('sum')) return 'Hash Map / Lookup';
    if (lowerCode.includes('left') && lowerCode.includes('right')) return 'Two Pointers';
    if (lowerCode.includes('queue') || lowerCode.includes('bfs')) return 'Breadth-first Search';
    if (lowerCode.includes('dfs') || lowerCode.includes('visited')) return 'Graph / DFS';
    if (lowerCode.includes('dp') || lowerCode.includes('memo')) return 'Dynamic Programming';
    return 'Imported Solution Pattern';
  };

  const buildDraftVideos = (importData: ProblemImport) => [
    {
      id: `${importData.slug}-video-search`,
      title: `Find tutorials for ${importData.title}`,
      channelName: 'YouTube search',
      thumbnailUrl: `https://img.youtube.com/vi/KLlXCFG5TnA/hqdefault.jpg`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${importData.title} LeetCode explanation`)}`,
    },
  ];

  const buildDraftSimilarQuestions = (importData: ProblemImport, patternName: string) => [
    {
      id: `${importData.slug}-variant-1`,
      title: `${patternName} variant`,
      description: 'Solve a nearby version of this problem by reusing the same core decision pattern.',
      logic: 'AI will later generate a precise related challenge. For now, rewrite the core loop and explain when the key condition changes.',
      starterCode: '# Rebuild the core logic here\n',
    },
    {
      id: `${importData.slug}-variant-2`,
      title: 'Constraint shift challenge',
      description: 'Practice how the solution changes when input size, ordering, or duplicates behave differently.',
      logic: 'Identify which assumption your accepted solution depends on, then describe the data structure or traversal that would replace it.',
      starterCode: '# Handle the changed constraint here\n',
    },
  ];

  const handleImportClick = async () => {
    if (!isReady || isImporting) return;
    setImportError('');

    try {
      const hasConflict = await checkConflict();
      if (hasConflict) {
        setIsConflictModalOpen(true);
      } else {
        await performImport('new');
      }
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Unable to check for existing imports.');
    }
  };

  return (
    <div className="page-stack animate-fade-in">
      <div className="import-page-container">
        <div className="import-card card">
          <div className="import-header">
            <h1>Import LeetCode Solution</h1>
            <p>Paste your accepted LeetCode solution and problem URL. This will be converted into a structured Knowledge Vault entry.</p>
          </div>

          <div className="import-form-sections">
            <ProblemUrlInput 
              value={url} 
              onChange={setUrl} 
              error={urlError} 
            />

            <ImportCodeEditor 
              code={code} 
              onChange={setCode} 
            />

            <NotesArea 
              value={notes} 
              onChange={setNotes} 
            />

            <div className="import-preview-panel">
              <div>
                <span className="eyebrow">Vault Preview</span>
                <h2>{previewTitle}</h2>
                <p>
                  Import creates a draft vault entry with your source code, notes, and a placeholder analysis block for the later AI pass.
                </p>
              </div>
              <div className="import-preview-meta">
                <span className="tag">{detectedSlug ?? 'No slug yet'}</span>
                <span className="tag">{detectedLanguage}</span>
                <span className={`status-dot ${isReady ? 'text-green' : 'text-muted'}`}>
                  <span className={`dot ${isReady ? 'success' : 'warning'}`} />
                  {isReady ? 'Ready' : 'Incomplete'}
                </span>
              </div>
            </div>
          </div>

          <ImportActionBar 
            isReady={isReady} 
            onImport={handleImportClick} 
            onClear={handleClear} 
            isImporting={isImporting}
          />

          {importError && (
            <div className="import-error" role="alert">
              <AlertCircle size={18} />
              <span>{importError}</span>
            </div>
          )}
        </div>
      </div>

      {isConflictModalOpen && (
        <ConflictModal 
          onUpdate={() => performImport('update')}
          onCreateNew={() => performImport('duplicate')}
          onCancel={() => setIsConflictModalOpen(false)}
        />
      )}

      {showToast && (
        <div className="toast-overlay animate-fade-in">
          <div className="toast-content">
            <div className="toast-message">
              <CheckCircle className="text-green" size={20} />
              <span>Solution imported successfully.</span>
            </div>
            <div className="toast-actions">
              <Link to="/vault" className="button ghost">
                Go to Vault
              </Link>
              {importedSolutionId ? (
                <Link to={`/vault/${importedSolutionId}`} className="button primary sm">
                  <ExternalLink size={14} />
                  Open in Knowledge Vault
                </Link>
              ) : importedSlug && (
                <Link to={`/vault/${importedSlug}`} className="button primary sm">
                  <ExternalLink size={14} />
                  Open in Knowledge Vault
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
