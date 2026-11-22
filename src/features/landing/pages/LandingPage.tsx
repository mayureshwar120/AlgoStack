import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, CheckCircle2, Code, HelpCircle, ChevronDown, 
  Play, BookOpen, Star, RefreshCw, BarChart2, Shield, 
  Settings, LayoutDashboard, Zap, 
  Database, BrainCircuit, Flame, Trophy, Award, Lock, Sparkles, Check, Info, XCircle,
  Download, Puzzle, GitCompare, Layers, ExternalLink
} from 'lucide-react';
import { AlgoStackLogo } from '../../../components/ui/AlgoStackLogo';
import '../../../styles/landing.css';

const GithubIcon = ({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={color} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const YoutubeIcon = ({ size = 20, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={color} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.53 3.53 12 3.53 12 3.53s-7.53 0-9.388.525a3.003 3.003 0 0 0-2.11 2.108C0 8.017 0 12 0 12s0 3.983.502 5.837a3.003 3.003 0 0 0 2.11 2.108c1.858.525 9.388.525 9.388.525s7.53 0 9.388-.525a3.003 3.003 0 0 0 2.11-2.108C24 15.983 24 12 24 12s0-3.983-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export function LandingPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'vault' | 'import' | 'learning' | 'flashcards'>('vault');
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(true);

  // Shared Showcase Mockup States
  const [importUrl, setImportUrl] = useState('https://leetcode.com/problems/reverse-linked-list');
  const [importCode, setImportCode] = useState(`class Solution:\n    def reverseList(self, head):\n        prev = None\n        curr = head\n        while curr:\n            nxt = curr.next\n            curr.next = prev\n            prev = curr\n            curr = nxt\n        return prev`);
  const [importNotes, setImportNotes] = useState('Classic 3-pointer swap logic.');
  const [importSuccess, setImportSuccess] = useState(false);

  const [vaultViewMode, setVaultViewMode] = useState<'list' | 'detail'>('list');
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultDiffFilter, setVaultDiffFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [vaultProblems, setVaultProblems] = useState([
    { title: 'Valid Parentheses', difficulty: 'Easy', status: 'In Progress', tags: ['String', 'Stack'], accept: 41.8 },
    { title: 'Koko Eating Bananas', difficulty: 'Medium', status: 'Needs Review', tags: ['Array', 'Binary Search'], accept: 48.7 },
    { title: 'LRU Cache', difficulty: 'Hard', status: 'Solved', tags: ['Linked List', 'Hash Table'], accept: 51.5 },
  ]);

  const [learningTab, setLearningTab] = useState<'focus' | 'revision' | 'weaknesses'>('focus');

  const [flashcardFlippedIndex, setFlashcardFlippedIndex] = useState<number | null>(null);
  const [flashcardDeckOpened, setFlashcardDeckOpened] = useState<boolean>(false);

  // Autoplay Guided Tour States
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; opacity: number; clicking: boolean }>({
    x: 50,
    y: 50,
    opacity: 0,
    clicking: false
  });

  const startTour = () => {
    setTourStep(1);
    setShowExplanation(false);
    setCursorPos({ x: 20, y: 20, opacity: 0, clicking: false });
    setImportUrl('');
    setImportSuccess(false);
    setVaultProblems([
      { title: 'Valid Parentheses', difficulty: 'Easy', status: 'In Progress', tags: ['String', 'Stack'], accept: 41.8 },
      { title: 'Koko Eating Bananas', difficulty: 'Medium', status: 'Needs Review', tags: ['Array', 'Binary Search'], accept: 48.7 },
      { title: 'LRU Cache', difficulty: 'Hard', status: 'Solved', tags: ['Linked List', 'Hash Table'], accept: 51.5 },
    ]);
    setVaultViewMode('list');
    setLearningTab('focus');
    setFlashcardFlippedIndex(null);
    setFlashcardDeckOpened(false);
  };

  useEffect(() => {
    if (tourStep === null) {
      setCursorPos(prev => ({ ...prev, opacity: 0 }));
      return;
    }

    let t1: any;
    let t2: any;
    let t3: any;
    let t4: any;
    let t5: any;
    let t6: any;
    let t7: any;

    if (tourStep === 1) {
      setActiveTab('import');
      setCursorPos({ x: 20, y: 20, opacity: 1, clicking: false });
      
      let fullUrl = 'https://leetcode.com/problems/reverse-linked-list';
      let currentUrl = '';
      let charIdx = 0;
      
      const typeInterval = setInterval(() => {
        if (charIdx < fullUrl.length) {
          currentUrl += fullUrl[charIdx];
          setImportUrl(currentUrl);
          charIdx++;
        } else {
          clearInterval(typeInterval);
          // Glide cursor to Import button (x: 90%, y: 93%)
          setCursorPos({ x: 90, y: 93, opacity: 1, clicking: false });
          
          t1 = setTimeout(() => {
            // Click button
            setCursorPos({ x: 90, y: 93, opacity: 1, clicking: true });
            setImportSuccess(true);
            
            t2 = setTimeout(() => {
              setCursorPos({ x: 90, y: 93, opacity: 1, clicking: false });
              
              t3 = setTimeout(() => {
                setTourStep(2);
              }, 1200);
            }, 300);
          }, 1000); // 1000ms glide wait
        }
      }, 30);

      return () => {
        clearInterval(typeInterval);
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }

    if (tourStep === 2) {
      setActiveTab('vault');
      const hasProblem = vaultProblems.some(p => p.title === 'Reverse Linked List');
      if (!hasProblem) {
        setVaultProblems([
          { title: 'Reverse Linked List', difficulty: 'Easy', status: 'Solved', tags: ['Linked List', 'Recursion'], accept: 75.4 },
          ...vaultProblems
        ]);
      }
      
      // Let tab switch settle, then glide cursor to the newly added problem (x: 50%, y: 22%)
      t1 = setTimeout(() => {
        setCursorPos({ x: 50, y: 22, opacity: 1, clicking: false });
        
        t2 = setTimeout(() => {
          setCursorPos({ x: 50, y: 22, opacity: 1, clicking: true });
          setVaultViewMode('detail');
          
          t3 = setTimeout(() => {
            setCursorPos({ x: 50, y: 22, opacity: 1, clicking: false });
            
            t4 = setTimeout(() => {
              // Move cursor down to detailed workspace analysis area (x: 50%, y: 50%)
              setCursorPos({ x: 50, y: 50, opacity: 1, clicking: false });
              
              t5 = setTimeout(() => {
                setTourStep(3);
              }, 3000);
            }, 1000);
          }, 300);
        }, 1200); // Wait for glide
      }, 500);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
        clearTimeout(t5);
      };
    }

    if (tourStep === 3) {
      setActiveTab('learning');
      setVaultViewMode('list'); 
      setLearningTab('focus');
      
      setCursorPos({ x: 25, y: 15, opacity: 1, clicking: false });
      
      t1 = setTimeout(() => {
        // Glide to "Revision Due" tab
        setCursorPos({ x: 80, y: 5, opacity: 1, clicking: false });
        
        t2 = setTimeout(() => {
          setCursorPos({ x: 80, y: 5, opacity: 1, clicking: true });
          setLearningTab('revision');
          
          t3 = setTimeout(() => {
            setCursorPos({ x: 80, y: 5, opacity: 1, clicking: false });
            
            t4 = setTimeout(() => {
              // Glide to "Weak Areas" tab
              setCursorPos({ x: 92, y: 5, opacity: 1, clicking: false });
              
              t5 = setTimeout(() => {
                setCursorPos({ x: 92, y: 5, opacity: 1, clicking: true });
                setLearningTab('weaknesses');
                
                t6 = setTimeout(() => {
                  setCursorPos({ x: 92, y: 5, opacity: 1, clicking: false });
                  
                  t7 = setTimeout(() => {
                    setTourStep(4);
                  }, 2500);
                }, 300);
              }, 1200);
            }, 1000);
          }, 300);
        }, 1200);
      }, 1000);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
        clearTimeout(t5);
        clearTimeout(t6);
        clearTimeout(t7);
      };
    }

    if (tourStep === 4) {
      setActiveTab('flashcards');
      setFlashcardDeckOpened(false); // start with deck list
      setCursorPos({ x: 20, y: 20, opacity: 1, clicking: false });
      
      t1 = setTimeout(() => {
        // Glide cursor to the "Leetcode Core 75" deck (x: 50%, y: 22%)
        setCursorPos({ x: 50, y: 22, opacity: 1, clicking: false });
        
        t2 = setTimeout(() => {
          // Click deck to open it
          setCursorPos({ x: 50, y: 22, opacity: 1, clicking: true });
          setFlashcardDeckOpened(true);
          
          t3 = setTimeout(() => {
            setCursorPos({ x: 50, y: 22, opacity: 1, clicking: false });
            
            t4 = setTimeout(() => {
              // Move cursor down to choose the "Reverse Linked List" card (x: 50%, y: 50%)
              setCursorPos({ x: 50, y: 50, opacity: 1, clicking: false });
              
              t5 = setTimeout(() => {
                // Click card to flip it
                setCursorPos({ x: 50, y: 50, opacity: 1, clicking: true });
                setFlashcardFlippedIndex(1); // Flip "Reverse Linked List" card
                
                t6 = setTimeout(() => {
                  setCursorPos({ x: 50, y: 50, opacity: 1, clicking: false });
                  
                  t7 = setTimeout(() => {
                    setTourStep(5);
                  }, 4000); // Let them read the answer
                }, 300);
              }, 1200); // Wait for glide to card
            }, 1000); // Wait for deck open transition
          }, 300); // Wait for click release
        }, 1200); // Wait for glide to deck
      }, 500);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
        clearTimeout(t5);
        clearTimeout(t6);
        clearTimeout(t7);
      };
    }

    if (tourStep === 5) {
      setCursorPos({ x: 50, y: 50, opacity: 0, clicking: false });
      t1 = setTimeout(() => {
        setTourStep(null);
      }, 4000);
      return () => clearTimeout(t1);
    }
  }, [tourStep]);

  const getTourTip = (step: number) => {
    switch (step) {
      case 1:
        return 'Step 1: Paste LeetCode solution URL & accepted code. Watch problem importing...';
      case 2:
        return 'Step 2: Solution successfully imported! Synced to Knowledge Vault instantly. Opening deep workspace...';
      case 3:
        return 'Step 3: Learning Engine intelligence. Identifies what to focus on now, revision due, and weak area diagnostics...';
      case 4:
        return 'Step 4: Active concept recall. Flipping flashcard to review optimal implementation outline...';
      case 5:
        return '🎉 Tour Completed! AlgoStack sandbox is now yours. Explore tabs manually or try clicking elements!';
      default:
        return '';
    }
  };

  const isTourActive = tourStep !== null;

  // Trigger popup when activeTab changes (only if tour is not running)
  useEffect(() => {
    if (!isTourActive) {
      setShowExplanation(true);
    }
  }, [activeTab, isTourActive]);

  // Monitor scroll for header background styling
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'Extension', href: '#extension' },
    { label: 'How it Works', href: '#how-it-works' },
    { label: 'Showcase', href: '#showcase' },
    { label: 'FAQ', href: '#faq' }
  ];

  // Helper check if session is active to toggle Login/Dashboard button
  const hasSession = localStorage.getItem('recallhub_session_token') || localStorage.getItem('procode_session_token');

  return (
    <div className="landing-container">
      {/* Background blobs & grids */}
      <div className="glowing-blob-1" />
      <div className="glowing-blob-2" />
      <div className="glowing-blob-3" />
      <div className="grid-texture" />

      {/* Sticky Glass Navbar */}
      <nav className={`landing-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-content">
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <AlgoStackLogo size="large" />
          </Link>
          
          <div className="nav-links">
            {navLinks.map((link) => {
              if (link.href.startsWith('/')) {
                return (
                  <Link key={link.label} to={link.href} className="nav-link-item">
                    {link.label}
                  </Link>
                );
              }
              return (
                <a key={link.label} href={link.href} className="nav-link-item">
                  {link.label}
                </a>
              );
            })}
          </div>

          <div className="nav-actions">
            {hasSession ? (
              <Link to="/dashboard" className="btn-landing primary">
                Go to Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-landing ghost">
                  Login
                </Link>
                <Link to="/dashboard" className="btn-landing primary">
                  Go to Dashboard <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <motion.div 
            className="hero-text-container"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="hero-pill">
              <span className="hero-pill-dot" />
              <span>AlgoStack Platform is active</span>
            </div>
            
            <h1 className="hero-title">
              Never Forget Another Coding Problem.
            </h1>
            
            <p className="hero-description">
              An AI-powered coding second brain built specifically for interview preparation and long-term algorithmic knowledge retention.
            </p>
            
            <div className="hero-ctas">
              {hasSession ? (
                <Link to="/dashboard" className="btn-landing primary">
                  Open Dashboard <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link to="/dashboard" className="btn-landing primary">
                    Go to Dashboard <ArrowRight size={16} />
                  </Link>
                  <Link to="/register" className="btn-landing secondary">
                    Start Learning Free
                  </Link>
                </>
              )}
            </div>
          </motion.div>

          <motion.div 
            className="hero-mockup-container"
            initial={{ opacity: 0, scale: 0.95, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            {/* Interactive main problem workspace mockup */}
            <div className="mockup-main">
              {/* Window Controls */}
              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
                <span className="mockup-dot red" />
                <span className="mockup-dot yellow" />
                <span className="mockup-dot green" />
              </div>

              {/* Mockup content */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: '#9b9686', textTransform: 'uppercase', letterSpacing: '0.05em' }}>KNOWLEDGE VAULT</span>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, marginTop: '2px' }}>LRU Cache (#146)</h3>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <span style={{ background: 'rgba(212, 163, 71, 0.1)', color: '#d4a347', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', height: 'max-content', fontWeight: 600 }}>
                      Medium
                    </span>
                    <span style={{ background: 'rgba(143, 132, 214, 0.1)', color: '#8f84d6', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', height: 'max-content', fontWeight: 600 }}>
                      Linked List
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: '14px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#9b9686' }}>AI Solution Analysis</span>
                    <h4 style={{ fontSize: '14px', fontWeight: 600, marginTop: '4px', color: '#8f84d6', lineHeight: 1.4 }}>Hash Map + Doubly Linked List for O(1) ops</h4>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', padding: '14px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#9b9686' }}>Weighted Retention</span>
                    <h4 style={{ fontSize: '14px', fontWeight: 600, marginTop: '4px', color: '#d4a347', lineHeight: 1.4 }}>Walkthrough &amp; Remembering Test Ready</h4>
                  </div>
                </div>

                <div style={{ background: 'rgba(143, 132, 214, 0.05)', border: '1px dashed rgba(143, 132, 214, 0.2)', padding: '12px', borderRadius: '8px', fontSize: '12px', color: '#9b9686', display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <Sparkles size={14} color="#8f84d6" />
                  <span>Interactive Walkthrough, Alternative Solutions &amp; Remembering Test enabled.</span>
                </div>
              </div>
            </div>

            {/* Animated floating cards */}
            <motion.div 
              className="floating-card float-1"
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Database size={18} color="#8f84d6" />
                <div>
                  <h5 style={{ fontSize: '12px', fontWeight: 700 }}>Knowledge Vault</h5>
                  <span style={{ fontSize: '10px', color: '#9b9686' }}>Central Problem Archive</span>
                </div>
              </div>
            </motion.div>

            <motion.div 
              className="floating-card float-2"
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut', delay: 1 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrainCircuit size={18} color="#d4a347" />
                <div>
                  <h5 style={{ fontSize: '12px', fontWeight: 700 }}>AI Logic Analysis</h5>
                  <span style={{ fontSize: '10px', color: '#9b9686' }}>Walkthroughs &amp; Complexities</span>
                </div>
              </div>
            </motion.div>

            <motion.div 
              className="floating-card float-3"
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut', delay: 0.5 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <RefreshCw size={16} color="#47bfff" />
                <div>
                  <h5 style={{ fontSize: '12px', fontWeight: 700 }}>Remembering Tests</h5>
                  <span style={{ fontSize: '10px', color: '#9b9686' }}>Spaced Active Recall</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Product Pillars Ribbon */}
      <section className="stats-ribbon">
        <div className="stat-pillars-content">
          <div className="stat-pillar-card">
            <div className="stat-pillar-icon"><Database size={20} color="var(--lc-gold)" /></div>
            <h4>Knowledge Vault</h4>
            <p>Structured problem storage, notes, and weighted Vault Progress</p>
          </div>
          <div className="stat-pillar-card">
            <div className="stat-pillar-icon"><BrainCircuit size={20} color="var(--lc-accent)" /></div>
            <h4>AI Logic Analysis</h4>
            <p>Core intuitions, complexity maps, and interactive walkthroughs</p>
          </div>
          <div className="stat-pillar-card">
            <div className="stat-pillar-icon"><Sparkles size={20} color="var(--status-success)" /></div>
            <h4>Remembering Tests</h4>
            <p>Active recall challenges to rebuild logic from memory</p>
          </div>
          <div className="stat-pillar-card">
            <div className="stat-pillar-icon"><Puzzle size={20} color="var(--lc-gold)" /></div>
            <h4>LeetCode Extension</h4>
            <p>Instant one-click sync directly from your browser as you solve</p>
          </div>
        </div>
      </section>

      {/* Compatibility Ribbon */}
      <section className="landing-section" style={{ padding: '60px 0', background: 'rgba(255,255,255,0.01)' }}>
        <div className="section-container" style={{ textAlign: 'center' }}>
          <span className="section-eyebrow" style={{ marginBottom: '24px' }}>SEAMLESS COMPATIBILITY</span>
          <div className="comp-grid">
            <div className="comp-card">
              <Code size={24} color="#9b9686" />
              <span>LeetCode</span>
            </div>
            <div className="comp-card">
              <YoutubeIcon size={24} color="#9b9686" />
              <span>YouTube Tutorials</span>
            </div>
            <div className="comp-card">
              <GithubIcon size={24} color="#9b9686" />
              <span>GitHub Backups</span>
            </div>
            <div className="comp-card">
              <Sparkles size={24} color="#9b9686" />
              <span>AI Core Analysis</span>
            </div>
            <div className="comp-card">
              <Settings size={24} color="#9b9686" />
              <span>Monaco Workspace</span>
            </div>
          </div>
        </div>
      </section>

      {/* Target Audiences */}
      <section className="landing-section" id="features">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">TARGET AUDIENCE</span>
            <h2 className="section-title">Built for Algorithmic Thinkers</h2>
            <p className="section-subtitle">AlgoStack adapts to your workflow, whether you are prepping for a FAANG interview or looking to build a reference coding vault.</p>
          </div>

          <div className="audience-grid">
            <div className="audience-card">
              <div className="audience-icon"><BookOpen size={20} /></div>
              <h4>University Students</h4>
              <p>Reinforce data structures and algorithms learned in lectures with active spaced-repetition testing.</p>
            </div>
            <div className="audience-card">
              <div className="audience-icon"><Sparkles size={20} /></div>
              <h4>Interview Candidates</h4>
              <p>Keep core interview patterns hot in your mind. Go into coding sessions with absolute memory confidence.</p>
            </div>
            <div className="audience-card">
              <div className="audience-icon"><Code size={20} /></div>
              <h4>Software Engineers</h4>
              <p>Maintain your personal coding second brain. Save custom patterns, core insights, and optimal solutions.</p>
            </div>
            <div className="audience-card">
              <div className="audience-icon"><Award size={20} /></div>
              <h4>Competitive Coders</h4>
              <p>Document advanced structures, segment trees, and dynamic programming layouts to reuse instantly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Why AlgoStack? */}
      <section className="landing-section" style={{ background: 'rgba(255,255,255,0.01)' }}>
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">THE METHODOLOGY</span>
            <h2 className="section-title">Why Developers Forget</h2>
            <p className="section-subtitle">Solving hundreds of coding questions doesn't help if you forget the core logic within a month. Here is how we break the forgetting curve.</p>
          </div>

          <div className="why-grid">
            <div className="why-card">
              <div className="why-problem">
                <h4><XCircle size={16} /> The Forgetfulness Loop</h4>
                <p>You solve a tough medium problem. Three weeks later, you get the same problem in an interview and struggle because you forgot the mathematical constraint or trick.</p>
              </div>
              <div className="why-solution">
                <h4><CheckCircle2 size={16} /> AlgoStack Spaced Testing</h4>
                <p>We trigger a "Remembering Test" at key intervals. You don't just view the answer; you are forced to re-code the logic from instructions to lock it in your memory.</p>
              </div>
            </div>

            <div className="why-card">
              <div className="why-problem">
                <h4><XCircle size={16} /> Scattered Scribbles & Notes</h4>
                <p>Bookmarks, local markdown files, and Notion pages quickly get cluttered and unsearchable, and they lack compiler testing.</p>
              </div>
              <div className="why-solution">
                <h4><CheckCircle2 size={16} /> Centralized Knowledge Vault</h4>
                <p>A highly-structured dashboard containing clean code, AI-generated core insights, and interactive flashcards connected directly to compiler playgrounds.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section className="landing-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">CORE CAPABILITIES</span>
            <h2 className="section-title">Built for Algorithmic Retention</h2>
            <p className="section-subtitle">Explore a suite of integrated tools designed to accelerate comprehension and build durable recall.</p>
          </div>

          <div className="bento-grid">
            <div className="bento-card wide">
              <div className="bento-content" style={{ maxWidth: '50%' }}>
                <div className="bento-icon"><Sparkles size={18} /></div>
                <h4>AI Solution &amp; Logic Analysis</h4>
                <p>Deconstruct any problem into core intuitions, time &amp; space complexity boundaries, and line-by-line logic walkthroughs to truly master the underlying patterns.</p>
              </div>
              <div className="bento-preview-art" style={{ top: '15px', right: '15px', bottom: '15px', width: '45%', height: 'calc(100% - 30px)', opacity: 0.95, padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '9px', fontWeight: 700, fontFamily: 'JetBrains Mono', color: 'var(--color-accent)' }}>AI_LOGIC_ENGINE.analyze</span>
                  <span style={{ fontSize: '8px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--status-success)', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>O(1) AUX SPACE</span>
                </div>
                
                <div style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '6px', padding: '8px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left', overflow: 'hidden' }}>
                  <div style={{ fontSize: '9px', color: 'var(--color-gold)', fontWeight: 700, textTransform: 'uppercase' }}>Core Intuition</div>
                  <p style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.35 }}>
                    Maintain two pointers at boundaries. Compare heights to maximize container area monotonically.
                  </p>
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '8px', color: 'var(--color-text-muted)' }}>
                    <span>Step 1: Pointers init</span>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>Passed &#10003;</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px', color: 'var(--color-text-muted)' }}>
                    <span>Step 2: Area calculation</span>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>Passed &#10003;</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bento-card tall">
              <div className="bento-content">
                <div className="bento-icon"><GitCompare size={18} /></div>
                <h4>Better &amp; Alternative Solutions</h4>
                <p>Explore optimal trade-offs. Compare iterative, recursive, and auxiliary data structure approaches side-by-side to understand every angle.</p>
              </div>
              
              <div style={{ 
                height: '180px', 
                background: 'var(--color-bg)', 
                border: '1px solid var(--color-border)', 
                borderRadius: '10px', 
                padding: '12px', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '8px',
                position: 'relative',
                overflow: 'hidden',
                marginTop: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '9px', opacity: 0.8, fontFamily: 'JetBrains Mono' }}>
                  <span>TRADE-OFF MATRIX</span>
                  <span style={{ color: 'var(--status-success)', fontWeight: 700 }}>OPTIMAL</span>
                </div>
                
                <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '6px', padding: '6px 8px', fontSize: '9px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>Original: Hash Table</span>
                    <span style={{ color: 'var(--color-text-secondary)' }}>O(N) Space</span>
                  </div>
                  <span style={{ fontSize: '8px', color: 'var(--color-text-muted)' }}>Direct value lookup with memory overhead</span>
                </div>

                <div style={{ background: 'color-mix(in srgb, var(--color-accent) 8%, transparent)', border: '1px solid var(--color-accent)', borderRadius: '6px', padding: '6px 8px', fontSize: '9px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--color-accent)' }}>
                    <span>Alternative: Two Pointers</span>
                    <span>O(1) Space</span>
                  </div>
                  <span style={{ fontSize: '8px', color: 'var(--color-text-secondary)' }}>In-place sort and inward scan</span>
                </div>
              </div>

              <div className="bento-icon" style={{ alignSelf: 'flex-end', color: '#8f84d6', background: 'transparent', border: 'none', margin: 0 }}>
                <ArrowRight size={24} />
              </div>
            </div>

            <div className="bento-card" style={{ justifyContent: 'flex-start' }}>
              <div className="bento-content" style={{ zIndex: 20 }}>
                <div className="bento-icon"><Database size={18} /></div>
                <h4>Knowledge Vault</h4>
                <p>Categorized problem repository with tags, difficulty, notes, and weighted Vault Progress tracking.</p>
              </div>

              {/* High-fidelity library topic rows absolute-anchored at the bottom */}
              <div style={{
                position: 'absolute',
                bottom: '15px',
                left: '15px',
                right: '15px',
                height: '76px',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                textAlign: 'left',
                pointerEvents: 'none'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '8.5px', borderBottom: '1px solid var(--color-border)', paddingBottom: '3px', opacity: 0.6 }}>
                  <span>TOPIC REPOSITORY</span>
                  <span style={{ fontWeight: 700, color: 'var(--color-gold)' }}>PATTERN ARCHIVE</span>
                </div>
                
                {/* Topic Row 1 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
                  <span style={{ fontWeight: 600 }}>Arrays &amp; Hash Maps</span>
                  <span style={{ fontSize: '7.5px', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--status-warning)', padding: '1px 4px', borderRadius: '3px' }}>Medium</span>
                </div>

                {/* Topic Row 2 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
                  <span style={{ fontWeight: 600 }}>Linked Lists &amp; Pointers</span>
                  <span style={{ fontSize: '7.5px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--status-success)', padding: '1px 4px', borderRadius: '3px' }}>Easy</span>
                </div>
              </div>
            </div>

            <div className="bento-card wide" style={{ justifyContent: 'flex-start' }}>
              <div className="bento-content" style={{ maxWidth: '50%' }}>
                <div className="bento-icon"><BrainCircuit size={18} /></div>
                <h4>Learning Engine &amp; Study Intelligence</h4>
                <p>Your personal DSA learning intelligence. Analyzes your Vault activity, recall scores, and mistakes to show what needs attention now and what is due for revision.</p>
              </div>
              <div className="bento-preview-art" style={{ top: '15px', right: '15px', bottom: '15px', width: '45%', height: 'calc(100% - 30px)', opacity: 0.85, padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '9px', fontWeight: 700, opacity: 0.7, fontFamily: 'JetBrains Mono', color: 'var(--color-accent)' }}>STUDY_INTELLIGENCE.profile</span>
                  <span style={{ fontSize: '8px', background: 'rgba(212, 163, 71, 0.1)', color: 'var(--color-gold)', padding: '1px 5px', borderRadius: '3px', fontWeight: 600 }}>FOCUS NOW</span>
                </div>
                
                <div style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: '6px', padding: '8px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '10px', color: 'var(--color-text-primary)' }}>Priority: Binary Search</strong>
                    <span style={{ color: 'var(--status-warning)', fontWeight: 600, fontSize: '8px' }}>Boundary Mistake</span>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
                    <span style={{ opacity: 0.85 }}>Revision Due: LRU Cache</span>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: '8.5px' }}>Spaced Test</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
                    <span style={{ opacity: 0.85 }}>Topic Exposure: Arrays</span>
                    <span style={{ color: 'var(--status-success)', fontWeight: 600, fontSize: '8.5px' }}>Consistent &#10003;</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
                    <span style={{ opacity: 0.65 }}>Learning Consistency</span>
                    <span style={{ color: 'var(--color-gold)', fontSize: '8.5px', fontWeight: 600 }}>Active Pace</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="landing-section" id="how-it-works" style={{ background: 'rgba(255,255,255,0.01)' }}>
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">THE LIFE CYCLE</span>
            <h2 className="section-title">How AlgoStack Works</h2>
            <p className="section-subtitle">Six simple steps to permanently commit coding concepts to long-term memory.</p>
          </div>

          <div className="timeline-list">
            <div className="timeline-step">
              <div className="timeline-marker">1</div>
              <div className="timeline-content">
                <h4>Import Your Solution</h4>
                <p>Solve questions on your preferred coding platform, then paste the URL and your code into the AlgoStack Importer.</p>
              </div>
            </div>

            <div className="timeline-step">
              <div className="timeline-marker">2</div>
              <div className="timeline-content">
                <h4>Generate AI Core Insights</h4>
                <p>Our integrated AI structures the problem. It isolates the core decision matrix, intuition, key insight, and complexity maps.</p>
              </div>
            </div>

            <div className="timeline-step">
              <div className="timeline-marker">3</div>
              <div className="timeline-content">
                <h4>Organize Your Vault</h4>
                <p>Assign topics, group problems into logical clusters, and link similar questions together to practice pattern transfer.</p>
              </div>
            </div>

            <div className="timeline-step">
              <div className="timeline-marker">4</div>
              <div className="timeline-content">
                <h4>Active Recall Testing</h4>
                <p>Instead of reading code, test yourself. We present you with logic steps, and you type the solution from memory in our Monaco editor.</p>
              </div>
            </div>

            <div className="timeline-step">
              <div className="timeline-marker">5</div>
              <div className="timeline-content">
                <h4>Spaced Repetition Reminders</h4>
                <p>Based on your recall performance, we schedule automatic reminders. Problems with poor recall are surfaced sooner.</p>
              </div>
            </div>

            <div className="timeline-step">
              <div className="timeline-marker">6</div>
              <div className="timeline-content">
                <h4>FAANG Ready</h4>
                <p>Build permanent, easily retrievable memory paths. Go into interviews ready to discuss trade-offs and code flawlessly.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Product Showcase */}
      {/* Interactive Product Showcase */}
      <section className="landing-section" id="showcase">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">DEMO PREVIEW</span>
            <h2 className="section-title">Experience AlgoStack</h2>
            <p className="section-subtitle">Watch our autoplay tour or click the tabs below to explore the interactive sandbox.</p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginBottom: '40px', flexWrap: 'wrap' }}>
            <div className="showcase-tabs-container" style={{ margin: 0 }}>
              {(['vault', 'import', 'learning', 'flashcards'] as const).map((tab) => (
                <button
                  key={tab}
                  className={`showcase-tab-btn ${activeTab === tab && !isTourActive ? 'active' : ''}`}
                  onClick={() => {
                    setTourStep(null);
                    setActiveTab(tab);
                  }}
                >
                  {tab === 'vault' ? 'Knowledge Vault' : tab === 'import' ? 'Import Problem' : tab === 'learning' ? 'Learning Engine' : 'Flashcards'}
                </button>
              ))}
            </div>
            <button
              onClick={startTour}
              style={{
                background: 'var(--color-gold)',
                color: '#101A33',
                border: 'none',
                borderRadius: '12px',
                padding: '10px 18px',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px color-mix(in srgb, var(--color-gold) 20%, transparent)',
                transition: 'all 0.2s ease',
                outline: 'none'
              }}
            >
              <Play size={14} fill="currentColor" />
              <span>Autoplay Tour</span>
            </button>
          </div>

        {/* Autoplay Tour Tip Banner (Positioned above mockup frame to prevent blocking content) */}
        <AnimatePresence>
          {isTourActive && (
            <motion.div
              initial={{ height: 0, opacity: 0, scale: 0.95 }}
              animate={{ height: 'auto', opacity: 1, scale: 1 }}
              exit={{ height: 0, opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              style={{
                maxWidth: '900px',
                margin: '-20px auto 25px',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '12px 20px',
                boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                textAlign: 'left',
                overflow: 'hidden'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Sparkles size={16} color="var(--color-gold)" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{getTourTip(tourStep)}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontFamily: 'JetBrains Mono' }}>Step {tourStep} of 5</span>
                <button
                  onClick={() => setTourStep(null)}
                  style={{
                    background: 'color-mix(in srgb, var(--color-gold) 15%, transparent)',
                    color: 'var(--color-gold)',
                    border: '1px solid var(--color-border)',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    fontWeight: 700,
                    outline: 'none',
                    transition: 'all 0.2s ease'
                  }}
                >
                  Skip
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

          <div className="showcase-mockup-frame" style={{ position: 'relative' }}>
            <div className="mockup-header">
              <div className="mockup-dot-group">
                <span className="mockup-dot red" />
                <span className="mockup-dot yellow" />
                <span className="mockup-dot green" />
              </div>
              <div className="mockup-url-bar">
                algostack.dev/{activeTab}
              </div>
            </div>

            <div className="mockup-body" style={{ position: 'relative', height: 'calc(100% - 40px)', padding: '24px', overflow: 'hidden' }}>

              {/* Virtual Cursor Animation */}
              {isTourActive && (
                <motion.div
                  animate={{
                    left: cursorPos.x + '%',
                    top: cursorPos.y + '%',
                    opacity: cursorPos.opacity,
                    scale: cursorPos.clicking ? 0.8 : 1
                  }}
                  transition={{
                    type: 'tween',
                    ease: 'easeInOut',
                    duration: 0.8
                  }}
                  style={{
                    position: 'absolute',
                    width: '18px',
                    height: '18px',
                    pointerEvents: 'none',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: 'translate(-5px, -5px)'
                  }}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--color-gold)" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}>
                    <path d="M4.5 2v17.5l4.8-4.8 3.5 8.2 2.5-1.1-3.5-8.2 6.7.2L4.5 2z" />
                  </svg>
                  {cursorPos.clicking && (
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0.8 }}
                      animate={{ scale: 2.2, opacity: 0 }}
                      transition={{ duration: 0.4 }}
                      style={{
                        position: 'absolute',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '2px solid var(--color-gold)',
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, filter: 'blur(10px)', scale: 0.98 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{ opacity: 0, filter: 'blur(10px)', scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  style={{ height: '100%' }}
                >
                  <div className="mockup-view-container" style={{ height: '100%', overflow: 'hidden' }}>
                    {activeTab === 'vault' && (
                      <MockupVault
                        viewMode={vaultViewMode}
                        setViewMode={setVaultViewMode}
                        problems={vaultProblems}
                        setProblems={setVaultProblems}
                        search={vaultSearch}
                        setSearch={setVaultSearch}
                        diffFilter={vaultDiffFilter}
                        setDiffFilter={setVaultDiffFilter}
                      />
                    )}
                    {activeTab === 'import' && (
                      <MockupImport
                        url={importUrl}
                        setUrl={setImportUrl}
                        code={importCode}
                        setCode={setImportCode}
                        notes={importNotes}
                        setNotes={setImportNotes}
                        success={importSuccess}
                        setSuccess={setImportSuccess}
                      />
                    )}
                    {activeTab === 'learning' && (
                      <MockupLearning
                        activeView={learningTab}
                        setActiveView={setLearningTab}
                      />
                    )}
                    {activeTab === 'flashcards' && (
                      <MockupFlashcards
                        flippedIndex={flashcardFlippedIndex}
                        setFlippedIndex={setFlashcardFlippedIndex}
                        deckOpened={flashcardDeckOpened}
                        setDeckOpened={setFlashcardDeckOpened}
                      />
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Popup Explanation Overlay (only shown if tour is inactive) */}
              <AnimatePresence>
                {showExplanation && !isTourActive && (
                  <FeatureExplanationCard type={activeTab} onClose={() => setShowExplanation(false)} />
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Chrome Extension Section */}
      <section className="landing-section" id="extension" style={{ background: 'rgba(255,255,255,0.01)' }}>
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">BROWSER COMPANION</span>
            <h2 className="section-title">AlgoStack + LeetCode</h2>
            <p className="section-subtitle">Learn directly from the problems you solve.</p>
          </div>

          <div className="extension-container">
            {/* Top Grid: Explanation & Download CTA + Live Extension Preview */}
            <div className="extension-main-grid">
              <div className="extension-info-card">
                <div className="extension-badge">
                  <Puzzle size={14} />
                  <span>OFFICIAL CHROME EXTENSION</span>
                </div>

                <h3>Seamless LeetCode Integration</h3>
                
                <p>
                  Never lose track of problems you solve. The AlgoStack Chrome Extension runs quietly alongside your LeetCode sessions, capturing solution code, languages, and metadata with a single click.
                </p>

                <div className="extension-features-list">
                  <div className="extension-feature-item">
                    <CheckCircle2 size={16} />
                    <span><strong>Active Problem Detection:</strong> Automatically parses title, problem slug, difficulty, and your submitted solution directly from the LeetCode editor.</span>
                  </div>
                  <div className="extension-feature-item">
                    <CheckCircle2 size={16} />
                    <span><strong>One-Click Vault Sync:</strong> Sends problems directly to your local AlgoStack Knowledge Vault without copy-pasting.</span>
                  </div>
                  <div className="extension-feature-item">
                    <CheckCircle2 size={16} />
                    <span><strong>Deeper Analysis &amp; Retention:</strong> Automatically queues up AI logic analysis, alternative approaches, and spaced Remembering Tests.</span>
                  </div>
                </div>

                <div className="extension-download-group">
                  <a 
                    href="/algostack-extension.zip" 
                    download="algostack-extension.zip"
                    className="extension-download-btn"
                  >
                    <Download size={18} />
                    <span>Download AlgoStack Extension</span>
                  </a>
                  <div className="extension-download-meta">
                    <span>Package: algostack-extension.zip</span>
                    <span>•</span>
                    <span>Version 1.0.0</span>
                    <span>•</span>
                    <span>Manifest V3</span>
                  </div>
                </div>
              </div>

              {/* Extension Visual Mockup */}
              <div className="extension-preview-card">
                <div className="extension-preview-header">
                  <div className="extension-preview-title">
                    <AlgoStackLogo size="small" />
                    <span style={{ fontFamily: 'JetBrains Mono', fontSize: '11px', color: 'var(--lc-text)' }}>AlgoStack Bridge</span>
                  </div>
                  <div className="extension-preview-status">
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--status-success)', display: 'inline-block' }} />
                    <span>LeetCode Active</span>
                  </div>
                </div>

                <div className="extension-preview-body">
                  <div style={{ background: 'var(--lc-surface)', border: '1px solid var(--lc-border)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--lc-text-muted)', fontFamily: 'JetBrains Mono' }}>DETECTED PROBLEM</span>
                      <span style={{ fontSize: '8px', background: 'rgba(212, 163, 71, 0.1)', color: 'var(--lc-gold)', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>Medium</span>
                    </div>
                    <strong style={{ fontSize: '13px', color: 'var(--lc-text)' }}>146. LRU Cache</strong>
                    <div style={{ display: 'flex', gap: '6px', fontSize: '9px', color: 'var(--lc-text-muted)' }}>
                      <span>leetcode.com/problems/lru-cache</span>
                    </div>
                  </div>

                  <div style={{ background: 'var(--lc-surface)', border: '1px solid var(--lc-border)', borderRadius: '8px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '9px', color: 'var(--lc-text-muted)', display: 'block' }}>LANGUAGE &amp; EDITOR</span>
                      <strong style={{ fontSize: '11px', color: 'var(--lc-accent)' }}>Python 3 (Solution Code Ready)</strong>
                    </div>
                    <CheckCircle2 size={16} color="var(--status-success)" />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      type="button"
                      style={{
                        background: 'var(--lc-gold)',
                        color: '#101A33',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '10px',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Zap size={14} />
                      <span>Send to Knowledge Vault</span>
                    </button>
                    <span style={{ fontSize: '10px', color: 'var(--lc-text-muted)', textAlign: 'center' }}>
                      Sends problem to AlgoStack &bull; Prepares AI Walkthrough &amp; Tests
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* How It Works Flow */}
            <div className="extension-flow-container">
              <div className="extension-flow-header">
                <span className="section-eyebrow">INTEGRATED WORKFLOW</span>
                <h3 style={{ fontSize: '22px', fontWeight: 800, marginTop: '4px', marginBottom: '8px' }}>
                  LeetCode &rarr; AlgoStack Extension &rarr; Knowledge Vault
                </h3>
                <p style={{ color: 'var(--lc-text-muted)', fontSize: '14px', maxWidth: '600px', margin: '0 auto' }}>
                  From solving in your browser to structured retention in your personal vault in seconds.
                </p>
              </div>

              <div className="extension-flow-steps">
                <div className="extension-flow-step-card">
                  <div className="extension-flow-step-number">1</div>
                  <h5>Open Problem</h5>
                  <p>Open and solve any problem directly on LeetCode.</p>
                </div>

                <div className="extension-flow-step-card">
                  <div className="extension-flow-step-number">2</div>
                  <h5>Open Extension</h5>
                  <p>Click the AlgoStack icon in your browser toolbar.</p>
                </div>

                <div className="extension-flow-step-card">
                  <div className="extension-flow-step-number">3</div>
                  <h5>Add / Import Solution</h5>
                  <p>The extension captures your code and problem data.</p>
                </div>

                <div className="extension-flow-step-card">
                  <div className="extension-flow-step-number">4</div>
                  <h5>Sent to AlgoStack</h5>
                  <p>Transfers directly to your local AlgoStack workspace.</p>
                </div>

                <div className="extension-flow-step-card">
                  <div className="extension-flow-step-number">5</div>
                  <h5>Continue in Vault</h5>
                  <p>Review AI logic analysis, alternatives &amp; test recall.</p>
                </div>
              </div>
            </div>

            {/* Step-by-Step Installation Instructions */}
            <div className="extension-flow-container">
              <div className="extension-flow-header">
                <span className="section-eyebrow">EASY SETUP</span>
                <h3 style={{ fontSize: '20px', fontWeight: 800, marginTop: '4px', marginBottom: '8px' }}>
                  Installation Instructions
                </h3>
                <p style={{ color: 'var(--lc-text-muted)', fontSize: '13.5px', maxWidth: '600px', margin: '0 auto' }}>
                  Install the unpacked extension in Google Chrome or any Chromium browser in less than a minute.
                </p>
              </div>

              <div className="extension-instructions-grid">
                <div className="extension-instruction-card">
                  <span className="step-badge">STEP 01</span>
                  <h5>Download ZIP</h5>
                  <p>Click the download button above to get <code>algostack-extension.zip</code>.</p>
                </div>

                <div className="extension-instruction-card">
                  <span className="step-badge">STEP 02</span>
                  <h5>Extract Archive</h5>
                  <p>Unzip the downloaded folder to a permanent location on your drive.</p>
                </div>

                <div className="extension-instruction-card">
                  <span className="step-badge">STEP 03</span>
                  <h5>Enable Dev Mode</h5>
                  <p>Open <code>chrome://extensions</code> and toggle <strong>Developer mode</strong> (top right).</p>
                </div>

                <div className="extension-instruction-card">
                  <span className="step-badge">STEP 04</span>
                  <h5>Load Unpacked</h5>
                  <p>Click <strong>Load unpacked</strong> and select the extracted extension folder.</p>
                </div>

                <div className="extension-instruction-card">
                  <span className="step-badge">STEP 05</span>
                  <h5>Start with LeetCode</h5>
                  <p>Pin the extension, navigate to any LeetCode problem, and start capturing.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="landing-section" id="faq">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">FAQ</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">Got questions? We have compiled answers to the most common inquiries about AlgoStack.</p>
          </div>

          <div className="faq-list">
            {[
              {
                q: "What makes AlgoStack different from LeetCode or standard flashcards?",
                a: "LeetCode is where you solve problems, but it lacks structured mechanisms for long-term memory. Flashcards are too simple for code. AlgoStack combines spaced-repetition logic timelines with interactive compiler sandboxes (Monaco Editor), forcing you to write code from logic steps rather than just memorizing it."
              },
              {
                q: "How does the AlgoStack Chrome Extension work with LeetCode?",
                a: "The AlgoStack Chrome Extension runs directly in your browser. When you are on any LeetCode problem, opening the extension automatically captures the problem title, difficulty, language, and your solution code. With one click, it sends the problem directly to your AlgoStack Knowledge Vault for AI logic breakdown and spaced recall testing."
              },
              {
                q: "How do I install the Chrome Extension?",
                a: "Download the algostack-extension.zip from the Chrome Extension section on this page, extract the archive, open chrome://extensions in Google Chrome, enable 'Developer mode' in the top right, and click 'Load unpacked' to select the extracted folder."
              },
              {
                q: "Can I import problems from websites other than LeetCode?",
                a: "Yes. Our importer currently has tailored templates for LeetCode slugs, but you can paste code from YouTube scripts, GitHub snippets, or standard platforms. Our AI parses and generates clean core templates regardless of the source."
              },
              {
                q: "How does the Spaced Repetition engine schedule tests?",
                a: "When you complete a solution, AlgoStack sets an initial test date (typically in 2-3 days). Depending on whether your recall code passes logical checks and how long it took, the platform schedules subsequent reviews (e.g., 7 days, 14 days, 30 days)."
              },
              {
                q: "Is AlgoStack completely free to use?",
                a: "Yes! All core vault features, local playground compilers, spaced flashcards, study tracks, and the LeetCode Chrome Extension are 100% free and persisted locally in your environment."
              }
            ].map((faq, index) => (
              <div key={index} className="faq-item">
                <button className="faq-trigger" onClick={() => toggleFaq(index)}>
                  <span>{faq.q}</span>
                  <ChevronDown 
                    size={16} 
                    style={{ 
                      transform: openFaq === index ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease'
                    }} 
                  />
                </button>
                <AnimatePresence>
                  {openFaq === index && (
                    <motion.div
                      className="faq-answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="faq-answer-inner">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="landing-section" style={{ padding: '120px 0', borderTop: '1px solid rgba(255,255,255,0.03)', position: 'relative' }}>
        <div className="section-container" style={{ textAlign: 'center', position: 'relative', zIndex: 10 }}>
          <h2 style={{ fontSize: '48px', fontWeight: 800, marginBottom: '20px', letterSpacing: '-0.03em' }}>
            Build Your Second Brain Today.
          </h2>
          <p style={{ color: '#9b9686', fontSize: '18px', maxWidth: '600px', margin: '0 auto 36px', lineHeight: 1.6 }}>
            Permanently retain algorithm designs, speed up revision times, and walk into your next coding interview with confidence.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px' }}>
            {hasSession ? (
              <Link to="/dashboard" className="btn-landing primary">
                Enter Dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/dashboard" className="btn-landing primary">
                  Go to Dashboard <ArrowRight size={16} />
                </Link>
                <Link to="/register" className="btn-landing secondary">
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <AlgoStackLogo size="medium" />
            <p>AI-powered second brain for coding revision and interview prep. Built for engineers, by engineers.</p>
          </div>
          <div className="footer-col">
            <h5>Product</h5>
            <ul>
              <li><Link to="/dashboard">Dashboard</Link></li>
              <li><Link to="/vault">Knowledge Vault</Link></li>
              <li><Link to="/learning">Learning Tracks</Link></li>
              <li><Link to="/flashcards">Flashcards</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h5>Resources</h5>
            <ul>
              <li><a href="#extension">Chrome Extension</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#showcase">Interactive Demo</a></li>
              <li><a href="#faq">FAQ</a></li>
              <li><a href="https://github.com" target="_blank" rel="noreferrer">GitHub Project</a></li>
            </ul>
          </div>
          <div className="footer-col">
            <h5>Legal</h5>
            <ul>
              <li><a href="#faq">Terms of Service</a></li>
              <li><a href="#faq">Privacy Policy</a></li>
              <li><a href="#faq">Security Policy</a></li>
            </ul>
          </div>
        </div>
        
        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} AlgoStack Inc. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '16px' }}>
            <a href="https://github.com" style={{ color: 'inherit' }} aria-label="GitHub"><GithubIcon size={16} /></a>
            <a href="https://youtube.com" style={{ color: 'inherit' }} aria-label="YouTube"><YoutubeIcon size={16} /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* Tab Mockup Sub-components */

const FeatureExplanationCard = ({ type, onClose }: { type: 'vault' | 'import' | 'learning' | 'flashcards'; onClose: () => void }) => {
  const getInfo = () => {
    switch (type) {
      case 'vault':
        return {
          title: 'Knowledge Vault',
          icon: Database,
          tagline: 'Deep Review Workspace',
          features: [
            'Organized problem templates with tag & difficulty filtering.',
            'AI-extracted key insights, intuitions, and optimal solutions.',
            'Linked logical challenges to practice pattern variations.',
            'Personal scratchpad notes saved per problem for quick review.'
          ],
          color: 'var(--color-accent)'
        };
      case 'import':
        return {
          title: 'Import Problem',
          icon: Zap,
          tagline: 'Instant LeetCode Parser',
          features: [
            'Paste any LeetCode problem URL to auto-extract solution code.',
            'Automatic language detection and metadata parsing.',
            'Syncs code templates, tags, and notes to the Vault in one click.',
            'Generates AI-pass analysis placeholders for structured testing.'
          ],
          color: 'var(--color-gold)'
        };
      case 'learning':
        return {
          title: 'Learning Engine',
          icon: BrainCircuit,
          tagline: 'DSA Learning Intelligence & Study Planner',
          features: [
            'Analyzes your real Vault activity, test accuracy, and revision history.',
            'Identifies what to focus on now and highlights problems due for revision.',
            'Surfaces weak areas, mistake patterns, and topic exposure gaps.',
            'Keeps you in full control of your learning path with smart guidance.'
          ],
          color: 'var(--color-accent)'
        };
      case 'flashcards':
        return {
          title: 'Flashcards',
          icon: Award,
          tagline: 'Spaced Recall Decks',
          features: [
            'Mentally outline solution designs and flip cards to double-check.',
            'Quickly review complexities, edge cases, and implementations.',
            'Tracks memory accuracy to identify and queue up weak areas.',
            'Zero-pressure active learning to cement algorithm templates.'
          ],
          color: 'var(--status-success)'
        };
    }
  };

  const info = getInfo();
  const Icon = info.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(12, 12, 10, 0.5)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '20px'
      }}
    >
      <motion.div
        initial={{ scale: 0.95, y: 15, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 15, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '24px',
          maxWidth: '440px',
          width: '100%',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
          position: 'relative',
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text-secondary)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            outline: 'none'
          }}
        >
          <XCircle size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'color-mix(in srgb, ' + info.color + ' 12%, transparent)',
            color: info.color,
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Icon size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: 'var(--color-text-primary)' }}>
              {info.title}
            </h4>
            <span style={{ fontSize: '11px', color: info.color, fontWeight: 700, fontFamily: 'JetBrains Mono', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {info.tagline}
            </span>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: 0 }} />

        <ul style={{ padding: 0, margin: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {info.features.map((feat, i) => (
            <li key={i} style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', display: 'flex', gap: '8px', alignItems: 'flex-start', lineHeight: 1.45 }}>
              <span style={{ color: info.color, fontSize: '14px', lineHeight: 1 }}>•</span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={onClose}
          style={{
            width: '100%',
            height: '40px',
            background: info.color,
            color: '#101A33',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginTop: '4px',
            transition: 'all 0.2s ease',
            outline: 'none'
          }}
        >
          <span>Explore Interactive Demo</span>
          <ArrowRight size={14} />
        </button>
      </motion.div>
    </motion.div>
  );
};

const MockupVault = ({ viewMode, setViewMode, problems, setProblems, search, setSearch, diffFilter, setDiffFilter }: any) => {
  const filtered = problems.filter((p: any) => {
    const matchesDifficulty = diffFilter === 'All' || p.difficulty === diffFilter;
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
    return matchesDifficulty && matchesSearch;
  });

  if (viewMode === 'detail') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', color: 'var(--color-text-primary)', overflowY: 'auto', paddingRight: '4px', textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={() => setViewMode('list')}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              padding: '4px 10px',
              fontSize: '11px',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            ← Back to Library
          </button>
          <span style={{ fontSize: '10px', background: 'color-mix(in srgb, var(--status-success) 12%, transparent)', color: 'var(--status-success)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
            SOLVED (DRAFT SYNCHRONIZED)
          </span>
        </div>

        <div>
          <span style={{ fontSize: '10px', color: 'var(--color-accent)', fontWeight: 700, textTransform: 'uppercase' }}>Knowledge Vault Workspace</span>
          <h4 style={{ fontSize: '18px', fontWeight: 800, margin: '2px 0 6px' }}>Reverse Linked List</h4>
          <div style={{ display: 'flex', gap: '6px' }}>
            <span style={{ fontSize: '9px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--status-success)', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>Easy</span>
            <span style={{ fontSize: '9px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', padding: '2px 6px', borderRadius: '4px', color: 'var(--color-text-secondary)' }}>Linked List</span>
            <span style={{ fontSize: '9px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', padding: '2px 6px', borderRadius: '4px', color: 'var(--color-text-secondary)' }}>Recursion</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', flexShrink: 0 }}>
          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px' }}>
            <h5 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>Your Solution</h5>
            <pre style={{ margin: 0, fontSize: '9px', fontFamily: 'JetBrains Mono, monospace', color: 'var(--color-text-primary)', lineHeight: 1.4 }}>
{`def reverseList(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev, curr = curr, nxt
    return prev`}
            </pre>
          </div>

          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px' }}>
            <h5 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-gold)', textTransform: 'uppercase', marginBottom: '8px' }}>Better Solution Logic</h5>
            <strong style={{ fontSize: '11px', display: 'block', marginBottom: '4px' }}>Optimal Iterative Swap:</strong>
            <p style={{ fontSize: '9.5px', color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.4 }}>
              Maintain 3 pointers: prev, curr, and next. Overwrite pointer directions in O(N) time complexity and O(1) space complexity. No helper stack required.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h5 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', margin: 0 }}>Video Tutorials</h5>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--color-bg)', padding: '6px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
              <div style={{ width: '40px', height: '24px', background: '#e11d48', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '9px', fontWeight: 700 }}>YT</div>
              <div>
                <strong style={{ fontSize: '10px', display: 'block' }}>NeetCode Explanation</strong>
                <span style={{ fontSize: '8px', color: 'var(--color-text-secondary)' }}>14 mins • 450k views</span>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h5 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-success)', textTransform: 'uppercase', margin: '0 0 6px' }}>Remembering Test</h5>
            <div style={{ background: 'color-mix(in srgb, var(--color-success) 8%, transparent)', border: '1px solid var(--color-border)', padding: '8px', borderRadius: '6px', fontSize: '10px', color: 'var(--status-success)' }}>
              <strong>O(N) Constraints Test:</strong> Ready to evaluate loop correctness. Rebuild solution outline without viewing original code.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%', color: 'var(--color-text-primary)', overflowY: 'auto', paddingRight: '4px', textAlign: 'left' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '4px' }}>
          {(['All', 'Easy', 'Medium', 'Hard'] as const).map(diff => (
            <button
              key={diff}
              onClick={() => setDiffFilter(diff)}
              style={{
                height: '24px',
                padding: '0 8px',
                fontSize: '10px',
                fontWeight: 600,
                borderRadius: '4px',
                border: '1px solid var(--color-border)',
                background: diffFilter === diff ? 'var(--color-text-primary)' : 'var(--color-surface)',
                color: diffFilter === diff ? 'var(--color-bg)' : 'var(--color-text-primary)',
                cursor: 'pointer'
              }}
            >
              {diff}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            height: '24px',
            padding: '0 8px',
            fontSize: '10px',
            borderRadius: '4px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            width: '100px',
            outline: 'none'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {filtered.map((p: any) => (
          <div
            key={p.title}
            onClick={() => {
              setViewMode('detail');
            }}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              padding: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '11px',
              cursor: 'pointer',
              transition: 'border-color 0.2s'
            }}
          >
            <div>
              <strong style={{ fontSize: '12px', display: 'block', color: 'var(--color-text-primary)' }}>{p.title}</strong>
              <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                {p.tags.map((t: string) => (
                  <span key={t} style={{
                    fontSize: '8px',
                    background: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                    padding: '1px 4px',
                    borderRadius: '3px',
                    color: 'var(--color-text-secondary)'
                  }}>{t}</span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
              <span style={{
                fontSize: '8.5px',
                fontWeight: 700,
                color: p.difficulty === 'Easy' ? 'var(--status-success)' : p.difficulty === 'Medium' ? 'var(--status-warning)' : 'var(--status-error)',
                textTransform: 'uppercase'
              }}>{p.difficulty}</span>
              <span style={{
                fontSize: '8px',
                background: p.status === 'Solved' ? 'color-mix(in srgb, var(--status-success) 12%, transparent)' : 'color-mix(in srgb, var(--status-warning) 12%, transparent)',
                color: p.status === 'Solved' ? 'var(--status-success)' : 'var(--status-warning)',
                padding: '1px 5px',
                borderRadius: '3px',
                fontWeight: 600
              }}>{p.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const MockupImport = ({ url, setUrl, code, setCode, notes, setNotes, success, setSuccess }: any) => {
  const handleImport = () => {
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%', color: 'var(--color-text-primary)', overflowY: 'auto', paddingRight: '4px', textAlign: 'left' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Problem URL</span>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste LeetCode URL..."
          style={{
            height: '28px',
            padding: '0 8px',
            fontSize: '11px',
            borderRadius: '4px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            outline: 'none'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minHeight: '120px' }}>
        <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Solution Code</span>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{
            flex: 1,
            padding: '8px',
            fontSize: '10px',
            fontFamily: 'JetBrains Mono, monospace',
            borderRadius: '4px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg)',
            color: 'var(--color-text-primary)',
            resize: 'none',
            lineHeight: 1.4,
            outline: 'none'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Scratchpad Notes</span>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Personal notes..."
          style={{
            height: '28px',
            padding: '0 8px',
            fontSize: '11px',
            borderRadius: '4px',
            border: '1px solid var(--color-border)',
            background: 'var(--color-surface)',
            color: 'var(--color-text-primary)',
            outline: 'none'
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
        <span style={{ fontSize: '9.5px', color: 'var(--status-success)', fontWeight: 600, visibility: success ? 'visible' : 'hidden' }}>
          ✓ Solution Imported! Added to Vault.
        </span>
        <button
          onClick={handleImport}
          style={{
            height: '28px',
            padding: '0 12px',
            fontSize: '11px',
            fontWeight: 700,
            borderRadius: '6px',
            border: 'none',
            background: 'var(--color-gold)',
            color: '#101A33',
            cursor: 'pointer',
            marginLeft: 'auto'
          }}
        >
          Import Solution
        </button>
      </div>
    </div>
  );
};

const MockupLearning = ({ activeView, setActiveView }: { activeView: 'focus' | 'revision' | 'weaknesses'; setActiveView: (view: 'focus' | 'revision' | 'weaknesses') => void }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: 'var(--color-text-primary)', textAlign: 'left', overflow: 'hidden' }}>
      {/* Top Header / View Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'color-mix(in srgb, var(--color-gold) 15%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BrainCircuit size={14} color="var(--color-gold)" />
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '6px' }}>
              DSA LEARNING INTELLIGENCE
              <span style={{ fontSize: '8px', background: 'color-mix(in srgb, var(--color-gold) 18%, transparent)', color: 'var(--color-gold)', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>STUDY PLANNER</span>
            </div>
            <div style={{ fontSize: '9px', color: 'var(--color-text-secondary)' }}>Personalized insights powered by your real Vault problem interactions</div>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div style={{ display: 'flex', gap: '4px', background: 'var(--color-surface)', padding: '2px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
          <button
            onClick={() => setActiveView('focus')}
            style={{
              padding: '3px 8px',
              fontSize: '10px',
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              background: activeView === 'focus' ? 'var(--color-text-primary)' : 'transparent',
              color: activeView === 'focus' ? 'var(--color-bg)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <span>🎯</span> Focus Now
          </button>
          <button
            onClick={() => setActiveView('revision')}
            style={{
              padding: '3px 8px',
              fontSize: '10px',
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              background: activeView === 'revision' ? 'var(--color-text-primary)' : 'transparent',
              color: activeView === 'revision' ? 'var(--color-bg)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <span>🔄</span> Revision Due (2)
          </button>
          <button
            onClick={() => setActiveView('weaknesses')}
            style={{
              padding: '3px 8px',
              fontSize: '10px',
              fontWeight: 600,
              borderRadius: '4px',
              border: 'none',
              background: activeView === 'weaknesses' ? 'var(--color-text-primary)' : 'transparent',
              color: activeView === 'weaknesses' ? 'var(--color-bg)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <span>⚠️</span> Weak Areas
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: Dynamic Intel Content + Topic Knowledge Map */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.75fr', gap: '12px', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* Left Column: Interactive Views based on activeView */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', paddingRight: '4px' }}>
          {activeView === 'focus' && (
            <>
              {/* Hero Priority Recommendation */}
              <div style={{
                background: 'linear-gradient(135deg, color-mix(in srgb, var(--color-gold) 8%, var(--color-surface)) 0%, var(--color-surface) 100%)',
                border: '1px solid color-mix(in srgb, var(--color-gold) 35%, var(--color-border))',
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '8.5px', fontWeight: 700, background: 'var(--color-gold)', color: '#101A33', padding: '1px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                      PRIORITY FOCUS #1
                    </span>
                    <span style={{ fontSize: '9px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Sparkles size={10} color="var(--color-gold)" /> Highest Diagnostic Impact
                    </span>
                  </div>
                  <span style={{ fontSize: '9px', fontWeight: 600, color: 'var(--status-warning)' }}>Medium • Binary Search</span>
                </div>

                <div>
                  <h4 style={{ margin: '0 0 2px 0', fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                    Koko Eating Bananas
                  </h4>
                  <div style={{ fontSize: '9.5px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>Trigger: <strong style={{ color: 'var(--status-warning)' }}>3 boundary condition errors</strong> in recent tests</span>
                  </div>
                </div>

                <div style={{
                  background: 'color-mix(in srgb, var(--color-bg) 60%, transparent)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  padding: '7px 9px',
                  fontSize: '9.5px',
                  lineHeight: '1.4'
                }}>
                  <strong style={{ color: 'var(--color-gold)' }}>Diagnostic:</strong> Off-by-one pointer convergence. Setting <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--color-accent)' }}>right = mid</code> vs <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--color-accent)' }}>right = mid - 1</code> in monotonic feasibility check.
                </div>

                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px' }}>
                  <button style={{
                    flex: 1,
                    padding: '5px 10px',
                    fontSize: '9.5px',
                    fontWeight: 700,
                    borderRadius: '4px',
                    border: 'none',
                    background: 'var(--color-gold)',
                    color: '#101A33',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px'
                  }}>
                    <Zap size={11} fill="currentColor" /> Practice Remembering Test
                  </button>
                  <button style={{
                    padding: '5px 10px',
                    fontSize: '9.5px',
                    fontWeight: 600,
                    borderRadius: '4px',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                    color: 'var(--color-text-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Puzzle size={11} /> Transfer Logic
                  </button>
                </div>
              </div>

              {/* Similar Logic Reinforcement */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                    Similar Logic Challenge (Pattern Transfer)
                  </span>
                  <span style={{ fontSize: '8.5px', color: 'var(--color-accent)', fontWeight: 600 }}>94% Logic Match</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>Capacity To Ship Packages Within D Days</span>
                    <div style={{ fontSize: '9px', color: 'var(--color-text-secondary)' }}>Same monotonic search-on-answer template</div>
                  </div>
                  <span style={{ fontSize: '9px', padding: '2px 6px', borderRadius: '4px', background: 'color-mix(in srgb, var(--color-accent) 15%, transparent)', color: 'var(--color-accent)', fontWeight: 600 }}>
                    Transfer Test Ready
                  </span>
                </div>
              </div>
            </>
          )}

          {activeView === 'revision' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <RefreshCw size={12} color="var(--color-accent)" />
                    <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase' }}>Spaced Repetition Recall Queue</span>
                  </div>
                  <span style={{ fontSize: '8.5px', background: 'color-mix(in srgb, var(--status-warning) 15%, transparent)', color: 'var(--status-warning)', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                    2 Problems Due Today
                  </span>
                </div>
                <div style={{ fontSize: '9px', color: 'var(--color-text-secondary)', lineHeight: '1.3' }}>
                  Scheduled based on your past remembering scores and algorithmic forgetting curve.
                </div>
              </div>

              {/* Revision Item 1: Due Today */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid color-mix(in srgb, var(--status-warning) 40%, var(--color-border))',
                borderRadius: '6px',
                padding: '9px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>LRU Cache</span>
                    <span style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)' }}>• Hard</span>
                    <span style={{ fontSize: '8px', padding: '1px 5px', borderRadius: '3px', background: 'color-mix(in srgb, var(--status-warning) 20%, transparent)', color: 'var(--status-warning)', fontWeight: 700 }}>
                      DUE TODAY
                    </span>
                  </div>
                  <div style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    Last tested: 5 days ago (Score: 70%) • Retention decaying
                  </div>
                </div>
                <button style={{
                  padding: '4px 8px',
                  fontSize: '9px',
                  fontWeight: 700,
                  borderRadius: '4px',
                  border: 'none',
                  background: 'var(--color-accent)',
                  color: 'var(--color-bg)',
                  cursor: 'pointer'
                }}>
                  Recall Now
                </button>
              </div>

              {/* Revision Item 2: Due in 2 days */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '9px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>Valid Parentheses</span>
                    <span style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)' }}>• Easy</span>
                    <span style={{ fontSize: '8px', padding: '1px 5px', borderRadius: '3px', background: 'var(--color-surface-hover)', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      IN 2 DAYS
                    </span>
                  </div>
                  <div style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    Last tested: 14 days ago (Score: 100%) • Optimal retention
                  </div>
                </div>
                <span style={{ fontSize: '8.5px', color: 'var(--color-accent)', fontWeight: 600 }}>
                  Interval: 16d
                </span>
              </div>

              {/* Revision Item 3: Due in 5 days */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '9px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>Merge Intervals</span>
                    <span style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)' }}>• Medium</span>
                    <span style={{ fontSize: '8px', padding: '1px 5px', borderRadius: '3px', background: 'var(--color-surface-hover)', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                      IN 5 DAYS
                    </span>
                  </div>
                  <div style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    Last tested: 7 days ago (Score: 92%) • Scheduled
                  </div>
                </div>
                <span style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                  Interval: 12d
                </span>
              </div>
            </div>
          )}

          {activeView === 'weaknesses' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <BarChart2 size={12} color="var(--status-warning)" />
                  <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase' }}>Mistake Memory & Pattern Diagnostics</span>
                </div>
                <div style={{ fontSize: '9px', color: 'var(--color-text-secondary)', lineHeight: '1.3' }}>
                  Recurring struggle points detected across your Vault problem tests.
                </div>
              </div>

              {/* Diagnostic Card 1 */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid color-mix(in srgb, var(--status-warning) 30%, var(--color-border))',
                borderRadius: '6px',
                padding: '9px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--status-warning)' }}>
                    Binary Search: Range Bound Off-By-One
                  </span>
                  <span style={{ fontSize: '8px', padding: '1px 5px', borderRadius: '3px', background: 'color-mix(in srgb, var(--status-warning) 15%, transparent)', color: 'var(--status-warning)', fontWeight: 600 }}>
                    3 Failed Invariants
                  </span>
                </div>
                <div style={{ fontSize: '9px', color: 'var(--color-text-primary)', lineHeight: '1.3' }}>
                  Confusion between inclusive search intervals <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--color-gold)' }}>[l, r]</code> and boundary update <code style={{ fontFamily: 'JetBrains Mono', color: 'var(--color-gold)' }}>r = mid</code>.
                </div>
                <div style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={9} /> Impacted problems: Koko Eating Bananas, Search Rotated Array
                </div>
              </div>

              {/* Diagnostic Card 2 */}
              <div style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '9px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                    Dynamic Programming: State Representation
                  </span>
                  <span style={{ fontSize: '8px', padding: '1px 5px', borderRadius: '3px', background: 'var(--color-surface-hover)', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
                    Low Exposure
                  </span>
                </div>
                <div style={{ fontSize: '9px', color: 'var(--color-text-primary)', lineHeight: '1.3' }}>
                  Struggling to define clear subproblem base states before deriving recurrence relations.
                </div>
                <div style={{ fontSize: '8.5px', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={9} /> Impacted problems: Coin Change, House Robber
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: DSA Topic Knowledge Map & Study Planner Telemetry */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Topic Map */}
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '8px',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                DSA Topic Knowledge Map
              </span>
              <span style={{ fontSize: '8.5px', color: 'var(--color-accent)', fontWeight: 600 }}>Live Telemetry</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { topic: 'Arrays & Hashing', pct: 85, color: 'var(--color-accent)' },
                { topic: 'Two Pointers & Sliding', pct: 72, color: 'var(--color-accent)' },
                { topic: 'Binary Search', pct: 42, color: 'var(--status-warning)' },
                { topic: 'Trees & Graphs', pct: 60, color: 'var(--color-gold)' },
                { topic: 'Dynamic Programming', pct: 28, color: '#f87171' }
              ].map(item => (
                <div key={item.topic}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', marginBottom: '2px' }}>
                    <span style={{ fontWeight: 500, color: 'var(--color-text-primary)' }}>{item.topic}</span>
                    <span style={{ fontFamily: 'JetBrains Mono', fontWeight: 700, color: item.color }}>{item.pct}%</span>
                  </div>
                  <div style={{ height: '4px', background: 'var(--color-surface-hover)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${item.pct}%`, height: '100%', background: item.color, borderRadius: '2px' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* User Control Note */}
          <div style={{
            background: 'color-mix(in srgb, var(--color-surface) 60%, transparent)',
            border: '1px dashed var(--color-border)',
            borderRadius: '8px',
            padding: '9px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CheckCircle2 size={11} color="var(--color-accent)" />
              <span style={{ fontSize: '9.5px', fontWeight: 700, color: 'var(--color-text-primary)' }}>You Stay in Control</span>
            </div>
            <p style={{ margin: 0, fontSize: '8.5px', color: 'var(--color-text-secondary)', lineHeight: '1.35' }}>
              AlgoStack does not force an inflexible syllabus. You choose what to study; the Learning Engine surfaces what needs attention right now.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

const MockupFlashcards = ({ flippedIndex, setFlippedIndex, deckOpened, setDeckOpened }: any) => {
  const mockCards = [
    { topic: 'Arrays & Hash Maps', problem: 'Two Sum', front: 'Optimal approach logic?', back: 'Compute target - value complement. Save value to index map. Check complement presence in O(1) avg.' },
    { topic: 'Linked Lists', problem: 'Reverse Linked List', front: 'Temporal pointers used?', back: 'prev (None), curr (head), and nxt (stored curr.next during loop swap).' },
    { topic: 'Binary Search', problem: 'Koko Eating Bananas', front: 'Condition of speed k?', back: 'Monotonic function: if speed k works, all speeds > k work. Binary search range [1, max_pile].' },
  ];

  if (!deckOpened) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', color: 'var(--color-text-primary)', textAlign: 'left' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h5 style={{ fontSize: '12px', fontWeight: 700, margin: 0 }}>Flashcard Decks</h5>
          <span style={{ fontSize: '9px', color: 'var(--color-text-secondary)', fontFamily: 'JetBrains Mono' }}>3 Decks Available</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Deck 1 (Leetcode Core 75) */}
          <div
            onClick={() => setDeckOpened(true)}
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-gold)',
              borderRadius: '8px',
              padding: '14px',
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 12px rgba(212, 163, 71, 0.04)'
            }}
          >
            <div>
              <strong style={{ fontSize: '13px', display: 'block', color: 'var(--color-text-primary)' }}>Leetcode Core 75</strong>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Fundamental DSA patterns flashcard collection.</span>
            </div>
            <div style={{ background: 'rgba(212, 163, 71, 0.1)', color: 'var(--color-gold)', fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>
              3 CARDS
            </div>
          </div>

          {/* Deck 2 (Graphs Track) */}
          <div
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '14px',
              opacity: 0.6,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>Graphs & DFS/BFS</strong>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Advanced traversal and cycle detection templates.</span>
            </div>
            <div style={{ background: 'var(--color-bg)', color: 'var(--color-text-secondary)', fontSize: '10px', padding: '4px 10px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>
              12 CARDS
            </div>
          </div>

          {/* Deck 3 (DP Track) */}
          <div
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '14px',
              opacity: 0.6,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>Dynamic Programming</strong>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>Knapsack, LCS, and interval optimization formulations.</span>
            </div>
            <div style={{ background: 'var(--color-bg)', color: 'var(--color-text-secondary)', fontSize: '10px', padding: '4px 10px', borderRadius: '4px', fontFamily: 'JetBrains Mono' }}>
              8 CARDS
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%', color: 'var(--color-text-primary)', textAlign: 'left' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => {
              setDeckOpened(false);
              setFlippedIndex(null);
            }}
            style={{
              background: 'none',
              border: '1px solid var(--color-border)',
              borderRadius: '4px',
              color: 'var(--color-text-secondary)',
              fontSize: '10px',
              padding: '2px 6px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              fontWeight: 600
            }}
          >
            ← Back
          </button>
          <h5 style={{ fontSize: '11px', fontWeight: 700, margin: 0 }}>Reviewing: Leetcode Core 75</h5>
        </div>
        <span style={{ fontSize: '9px', color: 'var(--color-text-secondary)', fontFamily: 'JetBrains Mono' }}>3 Active Cards</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', paddingRight: '4px' }}>
        {mockCards.map((card, i) => {
          const isFlipped = flippedIndex === i;
          return (
            <div
              key={i}
              onClick={() => setFlippedIndex(isFlipped ? null : i)}
              style={{
                background: 'var(--color-surface)',
                border: `1px solid ${isFlipped ? 'var(--status-success)' : 'var(--color-border)'}`,
                borderRadius: '8px',
                padding: '12px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                position: 'relative',
                transition: 'all var(--transition-base)',
                boxShadow: isFlipped ? '0 4px 12px rgba(22, 163, 74, 0.06)' : 'none'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: '8px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', padding: '1px 5px', borderRadius: '3px', color: 'var(--color-text-secondary)', fontFamily: 'JetBrains Mono' }}>
                  {card.topic.toUpperCase()}
                </span>
                <span style={{ fontSize: '8.5px', color: isFlipped ? 'var(--status-success)' : 'var(--color-accent)', fontWeight: 700 }}>
                  {isFlipped ? 'FLIPPED (CLICK TO RESET)' : 'CLICK TO REVEAL'}
                </span>
              </div>
              <strong style={{ fontSize: '12px', color: 'var(--color-text-primary)' }}>{card.problem}</strong>
              <div style={{
                fontSize: '11px',
                color: isFlipped ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                lineHeight: 1.4,
                padding: '6px',
                background: 'var(--color-bg)',
                borderRadius: '4px',
                borderLeft: `2.5px solid ${isFlipped ? 'var(--status-success)' : 'var(--color-accent)'}`
              }}>
                {isFlipped ? card.back : card.front}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
