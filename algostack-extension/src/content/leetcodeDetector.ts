import { LeetCodeDifficulty, LeetCodeProblem } from '../types/leetcode';

console.log('[AlgoStack Extension] Content script loaded');

class LeetCodeDetector {
  private currentProblem: LeetCodeProblem | null = null;
  private lastDetectedSlug: string | null = null;
  private retryTimeout: ReturnType<typeof setTimeout> | null = null;
  private observer: MutationObserver | null = null;
  private lastCheckedUrl: string = window.location.href;

  constructor() {
    this.init();
  }

  private init(): void {
    // 1. Initial detection
    this.runDetection(true);

    // 2. Setup SPA navigation listeners
    this.setupHistoryListeners();

    // 3. Setup MutationObserver for dynamic LeetCode DOM changes
    this.setupDOMObserver();

    // 4. Polling fallback for guaranteed URL change detection in SPA
    setInterval(() => {
      if (window.location.href !== this.lastCheckedUrl) {
        this.lastCheckedUrl = window.location.href;
        this.handleUrlChange();
      }
    }, 500);

    // 5. Message listener from popup / background
    this.setupMessageListeners();
  }

  /**
   * Parse the problem slug from the current URL path.
   * Format: /problems/:slug/...
   */
  private extractSlugFromUrl(): string | null {
    try {
      const match = window.location.pathname.match(/\/problems\/([^/]+)/);
      if (!match || !match[1]) return null;
      const slug = match[1].toLowerCase().trim();
      if (slug === 'all' || slug === 'favorite') return null;
      return slug;
    } catch (err) {
      console.error('[AlgoStack Extension] Failed to extract slug from URL:', err);
      return null;
    }
  }

  /**
   * Extract the clean problem title without index numbers (e.g. "1. Two Sum" -> "Two Sum").
   */
  private cleanTitle(rawTitle: string): string {
    return rawTitle
      .replace(/^\d+\.\s*/, '')
      .replace(/\s*-\s*LeetCode.*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Title detection with multiple fallback heuristics:
   * 1. Header link matching problem slug in description pane
   * 2. Common selectors ([data-cy="question-title"], .text-title-large, h4, etc.)
   * 3. Document Title ("1. Two Sum - LeetCode")
   * 4. Capitalized Slug fallback ("two-sum" -> "Two Sum")
   */
  private detectTitle(slug: string): string | null {
    try {
      // 1. Link matching problem slug in description pane
      const slugLink = document.querySelector<HTMLAnchorElement>(`a[href*="/problems/${slug}"]`);
      if (slugLink && slugLink.textContent) {
        const text = this.cleanTitle(slugLink.textContent);
        if (text && text.length > 1 && !text.toLowerCase().includes('submissions')) {
          return text;
        }
      }

      // 2. Modern LeetCode problem title element
      const modernTitleEl = document.querySelector(
        'div[class*="text-title-large"], div[class*="text-lg"] a, [data-cy="question-title"], div[class*="flex items-start"] a'
      );
      if (modernTitleEl && modernTitleEl.textContent) {
        const text = this.cleanTitle(modernTitleEl.textContent);
        if (text && text.length > 1) {
          return text;
        }
      }

      // 3. Heading element (h1, h2, h3, h4)
      const headings = document.querySelectorAll('h1, h2, h3, h4');
      for (let i = 0; i < headings.length; i++) {
        const text = headings[i].textContent?.trim();
        if (text && /^\d+\.\s+[A-Za-z0-9]/.test(text)) {
          return this.cleanTitle(text);
        }
      }

      // 4. Document title ("Two Sum - LeetCode" or "1. Two Sum - LeetCode")
      if (document.title && document.title.includes('LeetCode')) {
        const docTitle = this.cleanTitle(document.title);
        if (docTitle && !['Problems', 'Explore', 'LeetCode'].includes(docTitle)) {
          return docTitle;
        }
      }

      // 5. Fallback from slug
      return slug
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    } catch (err) {
      console.error('[AlgoStack Extension] Error detecting title:', err);
      return null;
    }
  }

  /**
   * Difficulty detection (Easy, Medium, Hard)
   */
  private detectDifficulty(): LeetCodeDifficulty | undefined {
    try {
      const difficultyClasses = [
        { selector: 'div[class*="text-olive"], div[class*="text-easy"], span[class*="text-easy"], [class*="difficulty-easy"]', diff: 'Easy' },
        { selector: 'div[class*="text-yellow"], div[class*="text-medium"], span[class*="text-medium"], [class*="difficulty-medium"]', diff: 'Medium' },
        { selector: 'div[class*="text-pink"], div[class*="text-hard"], span[class*="text-hard"], [class*="difficulty-hard"]', diff: 'Hard' },
      ];

      for (const item of difficultyClasses) {
        const el = document.querySelector(item.selector);
        if (el && el.textContent) {
          const text = el.textContent.trim();
          if (['Easy', 'Medium', 'Hard'].includes(text)) {
            return text as LeetCodeDifficulty;
          }
          return item.diff as LeetCodeDifficulty;
        }
      }

      const candidates = document.querySelectorAll('div, span, p');
      for (let i = 0; i < candidates.length; i++) {
        const text = candidates[i].textContent?.trim();
        if (text === 'Easy' || text === 'Medium' || text === 'Hard') {
          return text as LeetCodeDifficulty;
        }
      }

      return undefined;
    } catch (err) {
      console.error('[AlgoStack Extension] Error detecting difficulty:', err);
      return undefined;
    }
  }

  /**
   * Run the full detection algorithm.
   */
  public runDetection(isRetryCycle = false): LeetCodeProblem | null {
    try {
      const slug = this.extractSlugFromUrl();
      if (!slug) {
        this.currentProblem = null;
        return null;
      }

      const title = this.detectTitle(slug) || slug;
      const difficulty = this.detectDifficulty();
      const canonicalUrl = `https://leetcode.com/problems/${slug}/`;

      const problemData: LeetCodeProblem = {
        title,
        slug,
        url: canonicalUrl,
        difficulty,
        detectedAt: Date.now(),
      };

      const hasDifficulty = !!difficulty;
      const isNewSlug = slug !== this.lastDetectedSlug;

      if (isNewSlug || (hasDifficulty && !this.currentProblem?.difficulty)) {
        this.currentProblem = problemData;
        this.lastDetectedSlug = slug;

        // Development logs
        console.log('[AlgoStack Extension] Problem detected:', problemData);
        console.log('[AlgoStack Extension] Title:', problemData.title);
        console.log('[AlgoStack Extension] Slug:', problemData.slug);
        console.log('[AlgoStack Extension] Difficulty:', problemData.difficulty || 'Detecting...');

        this.persistProblem(problemData);
      } else {
        this.currentProblem = problemData;
      }

      // Retry if difficulty is still hydrating
      if (!hasDifficulty && isRetryCycle) {
        this.scheduleRetry(slug, 1);
      }

      return problemData;
    } catch (err) {
      console.error('[AlgoStack Extension] Detection encountered an error:', err);
      return null;
    }
  }

  /**
   * Retry detection after DOM renders/hydrates.
   */
  private scheduleRetry(slug: string, attempt: number): void {
    if (attempt > 4) return;
    if (this.retryTimeout) clearTimeout(this.retryTimeout);

    const delays = [300, 700, 1500, 3000];
    const delay = delays[attempt - 1] || 1000;

    this.retryTimeout = setTimeout(() => {
      const currentSlug = this.extractSlugFromUrl();
      if (currentSlug === slug) {
        const detected = this.runDetection(false);
        if (!detected?.difficulty) {
          this.scheduleRetry(slug, attempt + 1);
        }
      }
    }, delay);
  }

  /**
   * Persist current detected problem into chrome.storage.local
   */
  private persistProblem(problem: LeetCodeProblem): void {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        // Read existing problem data to keep any user-entered code intact
        chrome.storage.local.get(['currentProblem'], (res) => {
          const prev = res.currentProblem;
          const merged: LeetCodeProblem = {
            ...problem,
            // Retain user pasted code/language if on same slug
            language: prev?.slug === problem.slug ? prev.language : undefined,
            code: prev?.slug === problem.slug ? prev.code : undefined,
          };
          chrome.storage.local.set({
            currentProblem: merged,
            lastUpdated: Date.now(),
          });
        });
      }
    } catch (e) {
      console.warn('[AlgoStack Extension] Could not write to chrome.storage.local:', e);
    }
  }

  /**
   * Handle SPA URL changes
   */
  private handleUrlChange(): void {
    const newSlug = this.extractSlugFromUrl();
    if (newSlug !== this.lastDetectedSlug) {
      this.lastDetectedSlug = null;
      this.currentProblem = null;
      this.runDetection(true);
    }
  }

  /**
   * Setup History API interceptors for Next.js client-side navigations
   */
  private setupHistoryListeners(): void {
    const originalPushState = history.pushState;
    history.pushState = (...args: Parameters<typeof history.pushState>) => {
      originalPushState.apply(history, args);
      setTimeout(() => this.handleUrlChange(), 50);
    };

    const originalReplaceState = history.replaceState;
    history.replaceState = (...args: Parameters<typeof history.replaceState>) => {
      originalReplaceState.apply(history, args);
      setTimeout(() => this.handleUrlChange(), 50);
    };

    window.addEventListener('popstate', () => {
      setTimeout(() => this.handleUrlChange(), 50);
    });
  }

  /**
   * DOM Observer to detect when LeetCode loads or changes problem title/difficulty
   */
  private setupDOMObserver(): void {
    try {
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;

      this.observer = new MutationObserver(() => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          if (this.extractSlugFromUrl() && (!this.currentProblem || !this.currentProblem.difficulty)) {
            this.runDetection(false);
          }
        }, 200);
      });

      this.observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    } catch (err) {
      console.warn('[AlgoStack Extension] Could not initialize MutationObserver:', err);
    }
  }

  /**
   * Respond to messages from extension popup or background worker
   */
  private setupMessageListeners(): void {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.type === 'GET_PROBLEM_DATA') {
        const latest = this.runDetection(false) || this.currentProblem;
        sendResponse({
          success: !!latest,
          data: latest,
        });
        return true;
      }

      if (message.type === 'URL_CHANGED') {
        this.handleUrlChange();
        sendResponse({ success: true });
        return true;
      }

      return false;
    });
  }
}

// Instantiate detector
new LeetCodeDetector();
