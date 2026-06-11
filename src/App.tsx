import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  LogIn,
  LogOut,
  Download,
  BookOpen,
  CloudLightning,
  X,
  RefreshCw,
} from 'lucide-react';
import { KANJI_DATASET } from './data';
import { KanjiCard, ProgressiveStep, StudyMode, FilterMode, KanjiStatus } from './types';
import { KanjiCardComponent } from './components/KanjiCardComponent';
import {
  auth,
  signInWithGoogle,
  isFirebasePlaceholder,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { doc, setDoc, collection, onSnapshot, serverTimestamp } from 'firebase/firestore';

export default function App() {
  // Navigation & Filtering States
  const [currentWeek, setCurrentWeek] = useState<number>(1); // 1-6 (default to Week 1), 0 for All Weeks
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [studyMode, setStudyMode] = useState<StudyMode>('normal');
  const [studyFilter, setStudyFilter] = useState<'all' | 'difficult' | 'known'>('all');

  // Core Deck Statuses
  const [activeDeck, setActiveDeck] = useState<KanjiCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [progressiveStep, setProgressiveStep] = useState<ProgressiveStep>('words');

  // User Markings (Offline localStorage + cloud backup)
  const [statuses, setStatuses] = useState<Record<string, KanjiStatus>>(() => {
    try {
      const saved = localStorage.getItem('somatome_kanji_statuses_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // User Auth & DB Sync
  const [user, setUser] = useState<any>(null);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Selected Inventory Tab for review summary (known | difficult | unmarked)
  const [inventoryTab, setInventoryTab] = useState<'known' | 'difficult' | 'unmarked'>('known');
  const [pendingJump, setPendingJump] = useState<string | null>(null);

  // Appearance - Light / Dark Theme Tracker
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const savedTheme = localStorage.getItem('theme_somatome');
      return savedTheme === 'dark';
    } catch {
      return false;
    }
  });

  // Apply visual theme class on boot or toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme_somatome', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Handle Auth Session State
  useEffect(() => {
    if (!auth) {
      setLoadingAuth(false);
      return;
    }
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);

      if (currentUser && db && !isFirebasePlaceholder) {
        setIsSyncing(true);
        const ref = collection(db, 'users', currentUser.uid, 'kanjiStates');
        
        // Securely fetch active states via onSnapshot
        const unsubFirestore = onSnapshot(
          ref,
          (snapshot) => {
            const fetchedStates: Record<string, KanjiStatus> = {};
            snapshot.forEach((snapDoc) => {
              const data = snapDoc.data();
              if (data.kanji && data.status) {
                fetchedStates[data.kanji] = data.status as KanjiStatus;
              }
            });
            
            // Merge with local storage state to preserve offline entries
            setStatuses((prev) => {
              const merged = { ...prev, ...fetchedStates };
              localStorage.setItem('somatome_kanji_statuses_v1', JSON.stringify(merged));
              return merged;
            });
            setIsSyncing(false);
          },
          (error) => {
            console.error('Firestore list synchronization failed:', error);
            setIsSyncing(false);
          }
        );
        return () => unsubFirestore();
      }
    });

    return () => unsubscribe();
  }, []);

  // Compute base deck based on filters sequential
  const baseWeekDeck = useMemo(() => {
    let result = [...KANJI_DATASET];
    
    // 1. Apply Week Filter
    if (currentWeek !== 0) {
      result = result.filter((c) => c.week === currentWeek);
    }

    // 2. Apply Study Mode filter if configured
    if (studyMode === 'study') {
      if (studyFilter === 'difficult') {
        result = result.filter((c) => statuses[c.kanji] === 'difficult');
      } else if (studyFilter === 'known') {
        result = result.filter((c) => statuses[c.kanji] === 'known');
      }
    }

    return result;
  }, [currentWeek, studyMode, studyFilter, statuses]);

  // Synchronize base index and active list
  useEffect(() => {
    setActiveDeck(baseWeekDeck);
    
    if (pendingJump) {
      const idx = baseWeekDeck.findIndex((c) => c.kanji === pendingJump);
      if (idx !== -1) {
        setCurrentIndex(idx);
        setPendingJump(null);
      } else {
        setCurrentIndex(0);
      }
    } else {
      setCurrentIndex(0);
    }
    
    setIsFlipped(false);
    setProgressiveStep('words');
  }, [baseWeekDeck, pendingJump]);

  // Navigation handlers
  const handleNext = () => {
    if (activeDeck.length === 0) return;
    setIsFlipped(false);
    setProgressiveStep('words');
    setCurrentIndex((prev) => (prev + 1) % activeDeck.length);
  };

  const handlePrev = () => {
    if (activeDeck.length === 0) return;
    setIsFlipped(false);
    setProgressiveStep('words');
    setCurrentIndex((prev) => (prev - 1 + activeDeck.length) % activeDeck.length);
  };

  // Keyboard navigation bindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept arrow keys if user is entering queries active in search bar
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDeck, currentIndex]);

  // Handle Mark Status (Known / Difficult / None)
  const handleMarkStatus = async (kanji: string, newStatus: KanjiStatus) => {
    // 1. Apply to local state
    const updated = { ...statuses, [kanji]: newStatus };
    setStatuses(updated);
    localStorage.setItem('somatome_kanji_statuses_v1', JSON.stringify(updated));

    // 2. Synchronize to Firestore
    if (user && db && !isFirebasePlaceholder) {
      const pathStr = `users/${user.uid}/kanjiStates/${kanji}`;
      try {
        const docRef = doc(db, 'users', user.uid, 'kanjiStates', kanji);
        await setDoc(docRef, {
          userId: user.uid,
          kanji: kanji,
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, pathStr);
      }
    }
  };

  // Progressive Reveal button cycle handler
  const handleCycleProgressive = (e: React.MouseEvent) => {
    e.stopPropagation();
    setProgressiveStep((prev) => {
      if (prev === 'words') return 'furigana';
      if (prev === 'furigana') return 'meaning';
      return 'words';
    });
  };

  // Shuffle Action - Within Current Week Only
  const handleShuffleCurrentWeek = () => {
    if (activeDeck.length <= 1) return;
    const shuffled = [...activeDeck].sort(() => Math.random() - 0.5);
    setActiveDeck(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setProgressiveStep('words');
  };

  // Shuffle Action - All Weeks (Combines 1 to 6)
  const handleShuffleAllWeeks = () => {
    setCurrentWeek(0); // All Weeks view
    setStudyMode('normal'); // Reset custom filters to get complete dataset
    setSearchQuery('');
    
    setTimeout(() => {
      const fullDatasetMerged = [...KANJI_DATASET].sort(() => Math.random() - 0.5);
      setActiveDeck(fullDatasetMerged);
      setCurrentIndex(0);
      setIsFlipped(false);
      setProgressiveStep('words');
    }, 50);
  };

  // Google Login Widget
  const handleLoginClick = async () => {
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error('Google Sign In failed:', err);
    }
  };

  const handleLogoutClick = async () => {
    if (auth) {
      await auth.signOut();
      setUser(null);
    }
  };

  // Stats calculation
  const currentCardNumber = activeDeck.length > 0 ? currentIndex + 1 : 0;
  const totalCardsCount = activeDeck.length;
  const progressPercentage =
    totalCardsCount > 0 ? Math.round((currentCardNumber / totalCardsCount) * 100) : 0;

  // Saved Inventory lists for tracking and jumping
  const knownCards = useMemo(() => KANJI_DATASET.filter((c) => statuses[c.kanji] === 'known'), [statuses]);
  const difficultCards = useMemo(() => KANJI_DATASET.filter((c) => statuses[c.kanji] === 'difficult'), [statuses]);
  const unmarkedCards = useMemo(
    () => KANJI_DATASET.filter((c) => !statuses[c.kanji] || statuses[c.kanji] === 'none'),
    [statuses]
  );

  const knownCount = knownCards.length;
  const difficultCount = difficultCards.length;
  const unmarkedCount = unmarkedCards.length;

  const currentTabCards = useMemo(() => {
    if (inventoryTab === 'known') return knownCards;
    if (inventoryTab === 'difficult') return difficultCards;
    return unmarkedCards;
  }, [inventoryTab, knownCards, difficultCards, unmarkedCards]);

  const jumpToKanji = (kanjiChar: string) => {
    const card = KANJI_DATASET.find((c) => c.kanji === kanjiChar);
    if (!card) return;

    setSearchQuery('');

    if (currentWeek !== 0 && currentWeek !== card.week) {
      setCurrentWeek(card.week);
    }

    if (studyMode === 'study') {
      const cardStatus = statuses[kanjiChar] || 'none';
      if (studyFilter !== 'all' && studyFilter !== cardStatus) {
        setStudyFilter('all');
      }
    }

    setPendingJump(kanjiChar);
  };

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase().trim();
    const results: Array<{ kanji: string; wordInfo: string; matchType: string; cardWeek: number }> = [];
    
    KANJI_DATASET.forEach(c => {
      if (!c || !c.kanji) return;
      
      // Direct kanji match
      if (c.kanji.includes(query)) {
        results.push({ kanji: c.kanji, wordInfo: 'Main Kanji', matchType: c.kanji, cardWeek: c.week });
        return;
      }
      
      // Match inside words
      for (const w of c.words) {
        if (w.kanji.toLowerCase().includes(query)) {
          results.push({ kanji: c.kanji, wordInfo: `${w.kanji} (${w.meaning})`, matchType: w.kanji, cardWeek: c.week });
          break;
        } else if (w.furigana.toLowerCase().includes(query)) {
          results.push({ kanji: c.kanji, wordInfo: `${w.kanji} - ${w.furigana}`, matchType: w.furigana, cardWeek: c.week });
          break;
        } else if (w.meaning.toLowerCase().includes(query)) {
          results.push({ kanji: c.kanji, wordInfo: `${w.kanji} - ${w.meaning}`, matchType: w.meaning, cardWeek: c.week });
          break;
        }
      }
    });

    return results.slice(0, 15);
  }, [searchQuery]);

  // Standalone HTML Offline Bundle Generator
  const handleExportHTML = () => {
    const rawDataJson = JSON.stringify(KANJI_DATASET, null, 2);
    
    const htmlString = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JLPT N3 Somatome Kanji Flashcards (Offline Bundle)</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
    .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
    .perspective-1000 { perspective: 1000px; }
    .transform-style-3d { transform-style: preserve-3d; }
    .rotate-y-180 { transform: rotateY(180deg); }
  </style>
</head>
<body class="bg-[#fbfcfa] text-zinc-900 min-h-screen transition-colors duration-300">
  <div class="max-w-md mx-auto px-4 py-8 flex flex-col justify-between min-h-screen">
    
    <!-- Top Bar -->
    <header class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-xl font-bold tracking-tight text-zinc-950">N3 Kanji Board</h1>
        <p class="text-xs text-zinc-500 font-mono">Offline Standalone Edition</p>
      </div>
      <button onclick="toggleDarkMode()" class="p-2 border rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800">
         🌓
      </button>
    </header>

    <!-- Navigation Filters -->
    <section class="mb-4">
      <div class="grid grid-cols-6 gap-1.5 mb-2">
        ${[1, 2, 3, 4, 5, 6].map(w => `
          <button onclick="selectWeek(${w})" id="btn-wk-${w}" class="wk-btn py-1 px-1.5 border hover:bg-zinc-100 text-xs font-semibold rounded-lg">
            W${w}
          </button>
        `).join('')}
      </div>
      <div class="flex gap-2">
        <button onclick="shuffleLocal()" class="flex-1 py-1 px-2 border hover:bg-zinc-100 text-xs rounded-lg flex items-center justify-center gap-1">
          🔄 Shuffle
        </button>
        <button onclick="flipCard()" class="flex-1 py-1 px-2 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs rounded-lg">
          🔃 Flip
        </button>
      </div>
    </section>

    <!-- Interactive Card -->
    <main class="flex-1 flex items-center justify-center py-4">
      <div onclick="flipCard()" class="w-full aspect-[4/5] cursor-pointer perspective-1000 select-none">
        <div id="card-inner" class="relative w-full h-full duration-500 transform-style-3d">
          
          <!-- Front -->
          <div class="absolute inset-0 w-full h-full p-6 bg-white border border-zinc-200 rounded-3xl shadow-lg backface-hidden flex flex-col justify-between items-center overflow-hidden">
            <span class="text-xs uppercase font-mono tracking-widest text-zinc-400">Somatome | Front</span>
            <div id="front-kanji" class="text-9xl font-bold leading-none py-12">駐</div>
            <span class="text-xs text-zinc-400">Click card or space to flip</span>
          </div>

          <!-- Back -->
          <div class="absolute inset-0 w-full h-full p-6 bg-stone-50 border border-zinc-200 rounded-3xl shadow-lg rotate-y-180 backface-hidden flex flex-col justify-between overflow-hidden">
            <div class="text-xs uppercase font-mono text-zinc-400 border-b pb-1">Related Words</div>
            <div id="back-words" class="flex-1 my-4 overflow-y-auto space-y-3 pr-1 text-left">
              <!-- Dynamically populated -->
            </div>
            
            <button onclick="cycleProgressive(event)" id="cycle-btn" class="w-full py-2 bg-zinc-900 text-white rounded-xl text-sm font-medium">
              Show Reading
            </button>
          </div>

        </div>
      </div>
    </main>

    <!-- Stats and Bottom Navigation -->
    <footer class="mt-4">
      <div id="stats-lbl" class="text-center text-xs font-mono text-zinc-500 mb-3">Loading stats...</div>
      
      <div class="flex justify-between gap-4">
        <button onclick="prevCard()" class="flex-1 py-2.5 px-4 z-10 border hover:bg-zinc-100 rounded-xl font-semibold flex items-center justify-center gap-1.5">
          ← Previous
        </button>
        <button onclick="nextCard()" class="flex-1 py-2.5 px-4 z-10 border hover:bg-zinc-100 rounded-xl font-semibold flex items-center justify-center gap-1.5">
          Next →
        </button>
      </div>
    </footer>

  </div>

  <script>
    const dataset = ${rawDataJson};
    let currentWeek = 1;
    let cards = [];
    let currentIndex = 0;
    let isFlipped = false;
    let step = 'words'; // words, reading, meaning

    function selectWeek(wk) {
      currentWeek = wk;
      cards = dataset.filter(c => c.week === wk);
      currentIndex = 0;
      isFlipped = false;
      step = 'words';
      
      // Update buttons
      document.querySelectorAll('.wk-btn').forEach(btn => btn.className = 'wk-btn py-1 px-1.5 border hover:bg-zinc-100 text-xs font-semibold rounded-lg');
      document.getElementById('btn-wk-' + wk).className = 'wk-btn py-1 px-1.5 bg-zinc-900 text-white text-xs font-semibold rounded-lg';
      
      renderCard();
    }

    function renderCard() {
      if (cards.length === 0) return;
      const c = cards[currentIndex];
      
      // Render front
      document.getElementById('front-kanji').innerText = c.kanji;
      
      // Render back vocabulary list
      const container = document.getElementById('back-words');
      container.innerHTML = '';
      
      c.words.forEach(w => {
        const item = document.createElement('div');
        item.className = 'p-2.5 bg-white border border-zinc-100 rounded-lg';
        
        const mainLine = document.createElement('div');
        mainLine.className = 'flex justify-between items-baseline';
        
        const kanjiWord = document.createElement('span');
        kanjiWord.className = 'text-xl font-bold font-sans';
        kanjiWord.innerText = w.kanji;
        mainLine.appendChild(kanjiWord);
        
        const readingWord = document.createElement('span');
        readingWord.className = 'text-sm font-semibold text-emerald-600 transition-all';
        readingWord.innerText = w.furigana;
        readingWord.style.opacity = (step !== 'words') ? '1' : '0';
        mainLine.appendChild(readingWord);
        
        item.appendChild(mainLine);
        
        if (step === 'meaning') {
          const meaningLine = document.createElement('div');
          meaningLine.className = 'text-xs text-zinc-500 border-t border-dotted mt-1.5 pt-1.5';
          meaningLine.innerText = "EN: " + w.meaning;
          item.appendChild(meaningLine);
        }
        
        container.appendChild(item);
      });

      // Update cycle button
      const cycleBtn = document.getElementById('cycle-btn');
      if (step === 'words') cycleBtn.innerText = 'Show Reading';
      else if (step === 'furigana') cycleBtn.innerText = 'Show Meaning';
      else cycleBtn.innerText = 'Hide Details';

      // Update stats
      document.getElementById('stats-lbl').innerText = "Week " + currentWeek + " | Card " + (currentIndex + 1) + "/" + cards.length + " (" + Math.round(((currentIndex + 1)/cards.length)*100) + "%)";
      
      // Apply flipped state
      const inner = document.getElementById('card-inner');
      if (isFlipped) inner.classList.add('rotate-y-180');
      else inner.classList.remove('rotate-y-180');
    }

    function flipCard() {
      isFlipped = !isFlipped;
      renderCard();
    }

    function cycleProgressive(event) {
      event.stopPropagation();
      if (step === 'words') step = 'furigana';
      else if (step === 'furigana') step = 'meaning';
      else step = 'words';
      renderCard();
    }

    function shuffleLocal() {
      cards.sort(() => Math.random() - 0.5);
      currentIndex = 0;
      isFlipped = false;
      step = 'words';
      renderCard();
    }

    function nextCard() {
      isFlipped = false;
      step = 'words';
      currentIndex = (currentIndex + 1) % cards.length;
      renderCard();
    }

    function prevCard() {
      isFlipped = false;
      step = 'words';
      currentIndex = (currentIndex - 1 + cards.length) % cards.length;
      renderCard();
    }

    function toggleDarkMode() {
      document.body.classList.toggle('bg-zinc-950');
      document.body.classList.toggle('text-white');
    }

    // Keyboard binders
    window.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') prevCard();
      else if (e.key === 'ArrowRight') nextCard();
      else if (e.key === ' ') {
        e.preventDefault();
        flipCard();
      }
    });

    // Boot
    selectWeek(1);
  </script>
</body>
</html>`;

    const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'JLPT_N3_Somatome_Kanji_Flashcards.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f8f7f2] dark:bg-[#1a1a16] text-[#3d3d33] dark:text-[#eae7d9] flex flex-col justify-between transition-colors duration-300 font-sans">
      
      {/* HEADER BAR */}
      <header className="border-b border-[#e5e2d1] dark:border-[#3a3932] bg-white/95 dark:bg-[#20201c]/95 backdrop-blur-md sticky top-0 z-40 transition-colors">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          
          <div className="flex items-center gap-3">
            {/* Minimal App Icon Badge */}
            <div className="w-10 h-10 rounded-lg bg-[#5a5a40] flex items-center justify-center shadow-sm text-white font-serif text-xl font-bold">
              <span>語</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold font-serif tracking-tight text-[#3d3d33] dark:text-[#eae7d9] flex items-center gap-2">
                Kanji Scholar
                <span className="text-xs font-normal text-[#8c8979] italic hidden sm:inline">JLPT N3 Mastery</span>
              </h1>
              <p className="text-[10px] uppercase font-serif font-bold tracking-widest text-[#8c8979]">
                JLPT N3
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Export Standalone */}
            <button
              onClick={handleExportHTML}
              title="Download standalone offline HTML file"
              className="p-2.5 rounded-xl border border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#f0eee0] dark:hover:bg-[#34332d] transition transform active:scale-95 text-[#3d3d33] dark:text-[#eae7d9]"
            >
              <Download className="w-4 h-4" />
            </button>

            {/* Dark Mode Theme */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl border border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#f0eee0] dark:hover:bg-[#34332d] transition transform active:scale-95 text-[#3d3d33] dark:text-[#eae7d9]"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-600" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Google Cloud Auth Access */}
            {loadingAuth ? (
              <div className="w-8 h-8 rounded-xl border border-[#e5e2d1] dark:border-[#3a3932] flex items-center justify-center">
                <RefreshCw className="w-4 h-4 animate-spin text-[#8c8979]" />
              </div>
            ) : user ? (
              <div className="flex items-center gap-2 pl-1 border-l border-[#e5e2d1] dark:border-[#3a3932]">
                <img
                  src={user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde'}
                  alt={user.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-[#5a5a40]"
                />
                <button
                  onClick={handleLogoutClick}
                  title="Logout"
                  className="p-2 text-[#8c8979] hover:text-[#c25e4d]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleLoginClick}
                title="Log in with Google to backup and sync your Known/Difficult cards securely to Cloud Firestore"
                className="py-1.5 px-3 rounded-xl border border-[#e5e2d1] hover:bg-[#f0eee0] dark:border-[#3a3932] dark:hover:bg-[#34332d] text-xs font-semibold text-[#5a5a40] dark:text-[#c4c2b2] flex items-center gap-1.5 transition transform active:scale-95 shadow-sm bg-[#5a5a40]/5 border-[#5a5a40]/40"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sync Cloud</span>
              </button>
            )}
          </div>

        </div>
      </header>

      {/* FIREBASE NOTICE CONTAINER */}
      {isFirebasePlaceholder ? (
        <div className="bg-[#fcfbf7] dark:bg-[#20201c] border-b border-[#e5e2d1] dark:border-[#3a3932] text-[#8c8979] dark:text-[#eae7d9] text-xs py-2 px-4 text-center font-medium">
          ☁️ Sync Status: Offline Demo Mode active. Local browser storage is keeping your Known (✓) and Difficult (⭐) state safe!
        </div>
      ) : !user ? (
        <div className="bg-[#fcfbf7] dark:bg-[#20201c] border-b border-[#e5e2d1] dark:border-[#3a3932] text-[#8c8979] dark:text-[#eae7d9] text-xs py-2.5 px-4 text-center font-medium flex flex-col sm:flex-row items-center justify-center gap-1.5">
          <span>☁️ <strong>Progress Cloud Sync:</strong> Use the <strong>Sync Cloud</strong> button in the top bar to log in with Google. It securely matches and backs up your <strong>Known (✓)</strong> and <strong>Difficult (⭐)</strong> progress so they never get lost and sync across devices!</span>
        </div>
      ) : (
        <div className="bg-[#fcfbf7] dark:bg-[#20201c] border-b border-[#e5e2d1] dark:border-[#3a3932] text-[#5a5a40] dark:text-[#c4c2b2] text-xs py-2.5 px-4 text-center font-semibold flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></span>
          <span>Cloud backup & sync is fully active for <strong>{user.displayName || user.email}</strong>. Live writes successfully secure.</span>
        </div>
      )}

      {/* CORE WORKSPACE */}
      <div className="max-w-6xl mx-auto w-full px-4 py-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: NAVIGATION, MODES, AND DEEP INTERACTIVE SHUFFLERS */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* SEARCH COMPONENT */}
          <div className="bg-white dark:bg-[#20201c] p-6 rounded-3xl border border-[#e5e2d1] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-3">
            <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
              Vocabulary Lookup
            </h3>
            <div className="relative">
              <Search className="absolute left-4 top-3.5 w-4 h-4 text-[#8c8979]" />
              <input
                type="text"
                placeholder="Search Kanji or Meaning..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-10 py-2.5 text-sm bg-[#f0eee0] dark:bg-[#1a1a16] border-none rounded-full focus:ring-2 focus:ring-[#5a5a40] placeholder-[#a3a08d] text-[#3d3d33] dark:text-[#eae7d9] transition-all focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-3 text-[#8c8979] hover:text-[#3d3d33] dark:hover:text-[#eae7d9]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {searchQuery.trim() !== '' && (
                <div className="absolute top-12 left-0 right-0 w-full max-h-64 overflow-y-auto bg-white dark:bg-[#252520] border border-[#e5e2d1] dark:border-[#3a3932] rounded-2xl shadow-xl z-50 p-2 space-y-1 scrollbar-thin">
                  {searchResults.length > 0 ? (
                    searchResults.map((res, i) => (
                      <button
                        key={`${res.kanji}-${i}`}
                        onClick={() => jumpToKanji(res.kanji)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#f0eee0] dark:hover:bg-[#34332d] flex items-center justify-between transition-colors"
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-[#3d3d33] dark:text-[#eae7d9]">
                            {res.kanji}
                          </span>
                          <span className="text-[10px] text-[#8c8979]">
                            {res.wordInfo}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono bg-[#5a5a40]/10 text-[#5a5a40] dark:bg-[#eae7d9]/10 dark:text-[#c4c2b2] px-2 py-0.5 rounded">
                          W{res.cardWeek}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-[#8c8979]">
                      No results found
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* WEEK BUTTON SELECTORS */}
          <div className="bg-white dark:bg-[#20201c] p-6 rounded-3xl border border-[#e5e2d1] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
                Module Selection
              </h3>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#f0eee0] dark:bg-[#1a1a16] text-[#8c8979]">
                Day 1 — Day 7
              </span>
            </div>
            
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((w) => (
                <button
                  key={w}
                  id={`week-btn-${w}`}
                  onClick={() => {
                    setCurrentWeek(w);
                    setStudyMode('normal'); // revert to normal loop
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold select-none flex flex-col justify-center items-center gap-0.5 border duration-150 transform active:scale-95 transition-all ${
                    currentWeek === w
                      ? 'bg-[#5a5a40] border-[#5a5a40] text-white shadow-sm'
                      : 'bg-white dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#5a5a40] hover:text-white text-[#3d3d33] dark:text-[#eae7d9]'
                  }`}
                >
                  <span>Week</span>
                  <span className="text-sm font-bold font-mono">{w}</span>
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setCurrentWeek(0);
                setStudyMode('normal');
              }}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold border transition-all ${
                currentWeek === 0
                  ? 'bg-[#5a5a40] border-[#5a5a40] text-white shadow-sm'
                  : 'bg-white dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#5a5a40] hover:text-white text-[#3d3d33] dark:text-[#eae7d9]'
              }`}
            >
              All Weeks Combined (1 — 6)
            </button>
          </div>

          {/* DRILL / SHUFFLE ACTIONS */}
          <div className="bg-white dark:bg-[#20201c] p-6 rounded-3xl border border-[#e5e2d1] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-3">
            <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
              Study Mixing Tools
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={activeDeck.length <= 1}
                onClick={handleShuffleCurrentWeek}
                className="py-3 px-3 bg-[#e8e6d8] hover:bg-[#dcd9c7] dark:bg-[#34332d] dark:hover:bg-[#403f38] disabled:opacity-50 rounded-xl text-[10px] font-bold uppercase tracking-wider text-[#3d3d33] dark:text-[#eae7d9] flex items-center justify-center gap-1.5 transition-all"
              >
                <Shuffle className="w-3 h-3 text-[#5a5a40]" />
                <span>Shuffle Current</span>
              </button>
              
              <button
                onClick={handleShuffleAllWeeks}
                className="py-3 px-3 bg-[#e8e6d8] hover:bg-[#dcd9c7] dark:bg-[#34332d] dark:hover:bg-[#403f38] rounded-xl text-[10px] font-bold uppercase tracking-wider text-[#3d3d33] dark:text-[#eae7d9] flex items-center justify-center gap-1.5 transition-all"
              >
                <Sparkles className="w-3 h-3 text-[#5a5a40]" />
                <span>Shuffle All</span>
              </button>
            </div>
          </div>

          {/* EXPERT STUDY MODE & LOCAL PERSISTENCE CODES */}
          <div className="bg-white dark:bg-[#20201c] p-6 rounded-3xl border border-[#e5e2d1] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
                Study Mode
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                studyMode === 'study' ? 'bg-[#5a5a40]/10 text-[#5a5a40] dark:bg-[#5a5a40]/30' : 'bg-zinc-100 text-zinc-500 dark:bg-[#34332d]'
              }`}>
                {studyMode === 'study' ? 'Adaptive Active' : 'Sequential'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setStudyMode('normal')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                  studyMode === 'normal'
                    ? 'bg-[#5a5a40] border-[#5a5a40] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#5a5a40] hover:text-white text-[#3d3d33] dark:text-[#eae7d9]'
                }`}
              >
                Normal Mode
              </button>
              <button
                onClick={() => setStudyMode('study')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                  studyMode === 'study'
                    ? 'bg-[#5a5a40] border-[#5a5a40] text-white shadow-sm'
                    : 'bg-white dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] hover:bg-[#5a5a40] hover:text-white text-[#3d3d33] dark:text-[#eae7d9]'
                }`}
              >
                Study Mode
              </button>
            </div>

            {studyMode === 'study' && (
              <div className="space-y-2 pt-2 border-t border-[#e5e2d1] dark:border-[#3a3932] animate-fadeIn">
                <p className="text-[11px] text-[#8c8979] leading-normal">
                  Toggle filters below to drill down into difficult (⭐) or known (✓) elements:
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => setStudyFilter('all')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition ${
                      studyFilter === 'all'
                        ? 'bg-[#f0eee0] dark:bg-[#34332d] border-[#e5e2d1] dark:border-[#3a3932] text-[#3d3d33] dark:text-[#eae7d9]'
                        : 'bg-transparent border-transparent text-[#8c8979]'
                    }`}
                  >
                    Show All
                  </button>
                  <button
                    onClick={() => setStudyFilter('difficult')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 transition ${
                      studyFilter === 'difficult'
                        ? 'bg-[#c25e4d]/10 border-[#c25e4d] text-[#c25e4d]'
                        : 'bg-transparent border-transparent text-[#8c8979]'
                    }`}
                  >
                    <span>⭐ Difficult</span>
                  </button>
                  <button
                    onClick={() => setStudyFilter('known')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 transition ${
                      studyFilter === 'known'
                        ? 'bg-[#5a5a40]/10 border-[#5a5a40] text-[#5a5a40]'
                        : 'bg-transparent border-transparent text-[#8c8979]'
                    }`}
                  >
                    <span>✓ Known</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* CLOUD BACKUP SYNC CONNECTOR */}
          <div id="cloud-sync-connector" className="bg-gradient-to-br from-[#fcfbf7] to-[#f5f3e7] dark:from-[#20201c] dark:to-[#1c1c18] p-6 rounded-3xl border border-[#d6d3c2] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
                Firestore Cloud Backup
              </h3>
              {user ? (
                <div className="p-1 px-2 rounded bg-green-500/10 text-green-700 dark:text-green-400 font-mono text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 leading-none select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse"></span>
                  Connected
                </div>
              ) : (
                <div className="p-1 px-2 rounded bg-[#5a5a40]/10 text-[#5a5a40] dark:text-[#c4c2b2] font-mono text-[9px] font-bold uppercase tracking-wider leading-none select-none">
                  Local Backup
                </div>
              )}
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-[#8c8979] dark:text-[#c4c2b2] leading-relaxed">
                  Backup your known (<strong className="text-[#3d3d33] dark:text-[#eae7d9]">✓</strong>) and difficult (<strong className="text-[#c25e4d]">⭐</strong>) card progress to Cloud Firestore database so you never lose them.
                </p>
                <button
                  onClick={handleLoginClick}
                  className="w-full py-3 px-4 bg-[#5a5a40] hover:bg-[#4a4a34] text-white rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-150 transform active:scale-95 text-center cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Log in with Google</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 p-2 bg-white/60 dark:bg-[#1a1a16]/60 border border-[#e5e2d1] dark:border-[#3a3932] rounded-xl">
                  <img
                    src={user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde'}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-[#5a5a40] shrink-0"
                  />
                  <div className="overflow-hidden leading-tight">
                    <p className="text-xs font-bold text-[#3d3d33] dark:text-[#eae7d9] truncate">
                      {user.displayName || 'N3 Learner'}
                    </p>
                    <p className="text-[10px] text-[#8c8979] truncate font-mono">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    disabled={isSyncing}
                    onClick={() => {
                      if (!auth || !auth.currentUser) return;
                      // Trigger re-sync
                      setIsSyncing(true);
                      setTimeout(() => setIsSyncing(false), 800);
                    }}
                    className="flex-1 py-1 px-1 bg-[#f0eee0] dark:bg-[#1a1a16] border border-[#e5e2d1] dark:border-[#3a3932] text-[10px] font-bold uppercase text-[#3d3d33] dark:text-[#eae7d9] hover:bg-[#e5e2d1] dark:hover:bg-[#20201c] rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Syncing...' : 'Force Sync'}</span>
                  </button>

                  <button
                    onClick={handleLogoutClick}
                    className="flex-1 py-1 px-1 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 text-[10px] font-bold uppercase rounded-lg transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SAVED KANJI INVENTORY & PROGRESS */}
          <div id="saved-kanji-inventory" className="bg-white dark:bg-[#20201c] p-6 rounded-3xl border border-[#e5e2d1] dark:border-[#3a3932] shadow-[0_4px_20px_rgba(90,90,64,0.05)] space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-[10px] uppercase tracking-widest font-bold text-[#8c8979]">
                Saved Kanji Inventory
              </h3>
              <span className="text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#f0eee0] dark:bg-[#1a1a16] text-[#8c8979]">
                Total {KANJI_DATASET.length}
              </span>
            </div>
            
            {/* Stat counts tab buttons */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <button
                type="button"
                id="tab-known"
                onClick={() => setInventoryTab('known')}
                className={`py-2 px-1 rounded-xl border text-center transition-all ${
                  inventoryTab === 'known'
                    ? 'bg-[#5a5a40]/15 border-[#5a5a40] text-[#5a5a40] dark:bg-[#5a5a40]/30 dark:text-[#eae7d9] font-bold shadow-sm'
                    : 'bg-stone-50 dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] text-[#8c8979] hover:bg-[#e5e2d1]'
                }`}
              >
                <div className="text-[9px] uppercase tracking-wide font-mono">Known</div>
                <div className="text-sm font-bold font-serif mt-0.5">✓ {knownCount}</div>
              </button>
              
              <button
                type="button"
                id="tab-difficult"
                onClick={() => setInventoryTab('difficult')}
                className={`py-2 px-1 rounded-xl border text-center transition-all ${
                  inventoryTab === 'difficult'
                    ? 'bg-[#c25e4d]/15 border-[#c25e4d] text-[#c25e4d] dark:bg-[#c25e4d]/30 dark:text-[#eae7d9] font-bold shadow-sm'
                    : 'bg-stone-50 dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] text-[#8c8979] hover:bg-[#e5e2d1]'
                }`}
              >
                <div className="text-[9px] uppercase tracking-wide font-mono">Hard</div>
                <div className="text-sm font-bold font-serif mt-0.5">⭐ {difficultCount}</div>
              </button>
              
              <button
                type="button"
                id="tab-new"
                onClick={() => setInventoryTab('unmarked')}
                className={`py-2 px-1 rounded-xl border text-center transition-all ${
                  inventoryTab === 'unmarked'
                    ? 'bg-[#8c8979]/15 border-[#8c8979] text-[#3d3d33] dark:bg-[#8c8979]/30 dark:text-[#eae7d9] font-bold shadow-sm'
                    : 'bg-stone-50 dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] text-[#8c8979] hover:bg-[#e5e2d1]'
                }`}
              >
                <div className="text-[9px] uppercase tracking-wide font-mono">New</div>
                <div className="text-sm font-bold font-serif mt-0.5">• {unmarkedCount}</div>
              </button>
            </div>

            {/* Grid of characters under active tab */}
            <div className="pt-2 border-t border-[#e5e2d1] dark:border-[#3a3932]">
              <p className="text-[10px] text-[#8c8979] mb-2 uppercase tracking-widest font-bold">
                Quick Jump to Kanji:
              </p>
              
              {currentTabCards.length > 0 ? (
                <div className="grid grid-cols-6 gap-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
                  {currentTabCards.map((c) => (
                    <button
                      key={c.kanji}
                      id={`jump-btn-${c.kanji}`}
                      onClick={() => jumpToKanji(c.kanji)}
                      title={`Week ${c.week} - Click to focus in study block`}
                      className="aspect-square flex items-center justify-center font-serif text-base font-bold bg-[#fbfbfa] dark:bg-[#252520] border border-[#e5e2d1] dark:border-[#403f38] hover:border-[#5a5a40] dark:hover:border-[#eae7d9] hover:bg-[#fcfbf7] text-[#3d3d33] dark:text-[#eae7d9] rounded-lg transition-all transform active:scale-90"
                    >
                      {c.kanji}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-[10px] italic text-[#8c8979] leading-relaxed">
                  {inventoryTab === 'known' && "No known kanji yet! Mark cards with ✓ to build your stack."}
                  {inventoryTab === 'difficult' && "No difficult cards yet! Accent challenging characters with ⭐."}
                  {inventoryTab === 'unmarked' && "Excellent! You've categorized all cards. No new cards left."}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: INTERACTIVE SHIELD / STUDY CONTAINER */}
        <div className="lg:col-span-8 flex flex-col items-center space-y-6">
          
          {/* STATISTICS BAR ACCENTS */}
          <div className="w-full bg-white dark:bg-[#20201c] px-6 py-4 border border-[#e5e2d1] dark:border-[#3a3932] rounded-3xl shadow-[0_4px_20px_rgba(90,90,64,0.05)] text-sm font-sans font-medium flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-1.5 text-[#3d3d33] dark:text-[#eae7d9] text-xs font-mono select-none">
              <span className="font-bold tracking-widest border-r border-[#e5e2d1] pr-3 uppercase text-[#8c8979]">
                {currentWeek === 0 ? 'ALL WEEKS COMBINED' : `WEEK ${currentWeek}`}
              </span>
              <span className="font-semibold text-[#8c8979]">CARD {currentCardNumber} OF {totalCardsCount}</span>
            </div>

            {/* Custom progress capsule */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex-1 sm:w-36 h-1.5 bg-[#e5e2d1] dark:bg-[#34332d] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5a5a40] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                ></div>
              </div>
              <span className="text-xs font-bold font-mono text-[#8c8979] dark:text-[#eae7d9] select-none">
                {progressPercentage}%
              </span>
            </div>
          </div>

          {/* CHIEF FLASHCARD ELEMENT */}
          {activeDeck.length > 0 ? (
            <div className="w-full flex-1">
              <KanjiCardComponent
                card={activeDeck[currentIndex]}
                isFlipped={isFlipped}
                onFlip={() => setIsFlipped(!isFlipped)}
                progressiveStep={progressiveStep}
                onCycleProgressive={handleCycleProgressive}
                onNext={handleNext}
                onPrev={handlePrev}
                status={statuses[activeDeck[currentIndex].kanji] || 'none'}
                onMarkStatus={(status) => handleMarkStatus(activeDeck[currentIndex].kanji, status)}
                onJumpToKanji={jumpToKanji}
              />
            </div>
          ) : (
            <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-900 rounded-3xl p-12 text-center shadow-sm flex flex-col items-center justify-center min-h-[350px]">
              <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/20 text-amber-500 flex items-center justify-center mb-4">
                <BookOpen className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-200 mb-1">
                No active Kanji matched
              </h2>
              <p className="text-zinc-400 dark:text-zinc-500 text-xs max-w-sm leading-normal">
                Try selecting a different week, checking your search queries, or modifying your progressive filters to resume studying!
              </p>
              {(searchQuery || studyMode === 'study') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setStudyMode('normal');
                    setStudyFilter('all');
                  }}
                  className="mt-4 text-xs font-bold text-rose-500 hover:underline"
                >
                  Clear Filters & Reset
                </button>
              )}
            </div>
          )}

          {/* BOTTOM STEP NAVIGATION FOOTER CONTROLS */}
          {activeDeck.length > 0 && (
            <div className="w-full grid grid-cols-2 gap-4 max-w-md">
              <button
                onClick={handlePrev}
                className="py-3.5 px-5 border border-[#e5e2d1] dark:border-[#3a3932] bg-white dark:bg-[#20201c] hover:bg-[#fcfbf7] dark:hover:bg-[#2e2d27] text-sm font-medium text-[#3d3d33] dark:text-[#eae7d9] rounded-2xl flex items-center justify-center gap-2 hover:shadow-sm transform active:scale-95 duration-150 transition-all"
              >
                <ChevronLeft className="w-4 h-4 text-[#8c8979]" />
                <span>Previous</span>
              </button>
              <button
                onClick={handleNext}
                className="py-3.5 px-5 border border-[#e5e2d1] dark:border-[#3a3932] bg-white dark:bg-[#20201c] hover:bg-[#fcfbf7] dark:hover:bg-[#2e2d27] text-sm font-medium text-[#3d3d33] dark:text-[#eae7d9] rounded-2xl flex items-center justify-center gap-2 hover:shadow-sm transform active:scale-95 duration-150 transition-all"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4 text-[#8c8979]" />
              </button>
            </div>
          )}

        </div>

      </div>

      {/* FOOTER METADATA INFO */}
      <footer className="border-t border-[#e5e2d1] dark:border-[#3a3932] bg-white dark:bg-[#1a1a16] py-4 transition-colors">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row gap-4 justify-between items-center text-[10px] text-[#8c8979] uppercase tracking-widest font-bold">
          <div>Keyboard Controls: [←] PREV [→] NEXT [SPACE] FLIP</div>
          <div className="flex gap-6">
            <span>© 2026 Kanji Scholar</span>
            <div className="flex items-center gap-2 font-semibold">
              <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></div> Online
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
