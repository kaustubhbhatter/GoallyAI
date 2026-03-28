import React, { useState, useMemo, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Goal, KeyResult, Initiative, Status } from '../types';
import Button from './Button';
import Input from './Input';
import { useAuth } from '../context/AuthContext';
import { getUserGoals, saveUserGoals } from '../services/dbService';

// --- MOCK DATA ---
const INITIAL_GOALS: Goal[] = [
  {
    id: 'g1',
    title: "Launch New Corporate Website",
    keyResults: [
      {
        id: 'kr1',
        title: "Design & Development Phase",
        weight: 50,
        initiatives: [
          { id: 'i1', title: "Finalize Wireframes", dueDate: "2023-11-15", priority: 3, status: 'Done' },
          { id: 'i2', title: "Frontend Implementation", dueDate: "2023-12-01", priority: 5, status: 'In Progress' },
          { id: 'i3', title: "Backend API Integration", dueDate: "2023-12-10", priority: 4, status: 'Pending' },
        ]
      },
      {
        id: 'kr2',
        title: "Content Strategy & SEO",
        weight: 30,
        initiatives: [
          { id: 'i4', title: "Keyword Research", dueDate: "2023-11-20", priority: 4, status: 'Done' },
          { id: 'i5', title: "Draft Landing Page Copy", dueDate: "2023-12-05", priority: 3, status: 'In Progress' },
          { id: 'i6', title: "Create Blog Content Plan", dueDate: "2023-12-08", priority: 2, status: 'Pending' }
        ]
      },
      {
        id: 'kr3',
        title: "QA & Testing",
        weight: 20,
        initiatives: [
          { id: 'i7', title: "Unit Testing", dueDate: "2023-12-15", priority: 5, status: 'Pending' },
          { id: 'i8', title: "User Acceptance Testing", dueDate: "2023-12-20", priority: 5, status: 'Pending' }
        ]
      }
    ]
  },
  {
    id: 'g2',
    title: "Scale Engineering Team",
    keyResults: [
      {
        id: 'kr4',
        title: "Hiring Pipeline",
        weight: 60,
        initiatives: [
            { id: 'i9', title: "Hire 2 Seniors", dueDate: "2023-12-15", priority: 5, status: 'In Progress' },
            { id: 'i10', title: "Source 50 Candidates", dueDate: "2023-11-30", priority: 4, status: 'Done' }
        ]
      },
      {
        id: 'kr5',
        title: "Onboarding Process",
        weight: 40,
        initiatives: [
            { id: 'i11', title: "Revamp Wiki", dueDate: "2023-12-20", priority: 3, status: 'Pending' }
        ]
      }
    ]
  }
];

// --- TYPES FOR MODAL STATE ---
type ModalType = 'GOAL' | 'KR' | 'INITIATIVE' | null;
type ModalMode = 'CREATE' | 'EDIT';

interface ModalState {
  isOpen: boolean;
  type: ModalType;
  mode: ModalMode;
  // Context IDs to know where we are adding/editing
  goalId?: string;
  krId?: string;
  initId?: string;
  // Form Data
  data: {
    title: string;
    weight?: number;
    dueDate?: string;
    priority?: number;
  };
}

const DEFAULT_MODAL_STATE: ModalState = {
  isOpen: false,
  type: null,
  mode: 'CREATE',
  data: { title: '', weight: 0, dueDate: '', priority: 3 }
};

// --- HELPER COMPONENTS ---

const StatusBadge: React.FC<{ status: Status }> = ({ status }) => {
  const colors = {
    'Done': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    'In Progress': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'Pending': 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };
  
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${colors[status]} backdrop-blur-sm whitespace-nowrap`}>
      {status}
    </span>
  );
};

const PriorityStars: React.FC<{ priority: number, onClick?: (rating: number) => void }> = ({ priority, onClick }) => {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg 
          key={star} 
          onClick={(e) => {
            if (onClick) {
              e.stopPropagation();
              onClick(star);
            }
          }}
          className={`w-4 h-4 ${star <= priority ? 'text-amber-400' : 'text-gray-700'} ${onClick ? 'cursor-pointer hover:scale-110' : ''}`} 
          fill="currentColor" 
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
};

const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => (
  <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
    <div 
      className="bg-gradient-to-r from-blue-600 to-cyan-400 h-2 rounded-full transition-all duration-500" 
      style={{ width: `${Math.max(5, progress)}%` }}
    />
  </div>
);

const IconButton: React.FC<{ onClick: (e: React.MouseEvent) => void, icon: React.ReactNode, danger?: boolean, className?: string }> = ({ onClick, icon, danger, className = '' }) => (
  <button 
    onClick={onClick} 
    className={`p-1.5 rounded-md transition-colors ${danger ? 'text-red-400 hover:bg-red-500/20' : 'text-gray-400 hover:text-white hover:bg-white/10'} ${className}`}
  >
    {icon}
  </button>
);

const Modal: React.FC<{
  isOpen: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ isOpen, title, onClose, onSave, children, footer }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-noir-800 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
          <h3 className="text-xl font-bold text-white tracking-wide">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
          {children}
        </div>
        <div className="p-6 pt-0 flex gap-3 mt-auto bg-noir-800 border-t border-white/5 pt-4">
          {footer ? footer : (
             <>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                {onSave && <Button variant="primary" onClick={onSave}>Save Changes</Button>}
             </>
          )}
        </div>
      </div>
    </div>
  );
};

// --- LOGIC HOOKS ---

const useGoalsProgress = (goals: Goal[]) => {
  return useMemo(() => {
    return goals.map(goal => {
        // 1. Calculate KR Progress based on Initiatives
        const krsWithProgress = goal.keyResults.map(kr => {
        let totalPriority = 0;
        let earnedScore = 0;

        kr.initiatives.forEach(init => {
            const priorityWeight = init.priority;
            totalPriority += priorityWeight;

            let completion = 0;
            // Only 'Done' moves the marker
            if (init.status === 'Done') completion = 1;
            else completion = 0;
            
            earnedScore += (priorityWeight * completion);
        });

        const progress = totalPriority === 0 ? 0 : Math.round((earnedScore / totalPriority) * 100);
        return { ...kr, progress };
        });

        // 2. Calculate Goal Progress based on KRs weights
        let totalWeight = 0;
        let weightedProgressSum = 0;

        krsWithProgress.forEach(kr => {
        totalWeight += kr.weight;
        weightedProgressSum += (kr.progress * kr.weight);
        });

        const goalProgress = totalWeight === 0 ? 0 : Math.round(weightedProgressSum / totalWeight);

        return {
            ...goal,
            progress: goalProgress,
            keyResults: krsWithProgress
        };
    });
  }, [goals]);
};


const GoalTracker: React.FC = () => {
  const { user } = useAuth();
  // Goals state initialized based on simple check, but effect will overwrite for auth users
  const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const processedGoals = useGoalsProgress(goals);
  const [expandedKRs, setExpandedKRs] = useState<string[]>([]);
  
  // Modal State
  const [modalState, setModalState] = useState<ModalState>(DEFAULT_MODAL_STATE);
  
  // AI Goal Creation State
  const [aiTab, setAiTab] = useState<'MANUAL' | 'AI'>('MANUAL');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedGoal, setGeneratedGoal] = useState<Goal | null>(null);

  // --- DATA SYNC EFFECT ---
  useEffect(() => {
    let active = true;
    
    if (user) {
        setIsFetching(true);
        // Fetch from DB if user is logged in
        getUserGoals(user.uid).then(dbGoals => {
            if (active) {
                setGoals(dbGoals || []); // If no goals in DB, user starts with empty slate
                setDataLoaded(true);
                setIsFetching(false);
            }
        }).catch(err => {
            console.error(err);
            if (active) setIsFetching(false);
        });
    } else {
        // Reset to defaults if logged out
        setGoals(INITIAL_GOALS);
        setDataLoaded(true); // Default data is effectively "loaded"
        setIsFetching(false);
    }
    
    return () => { active = false; };
  }, [user]);

  // --- AUTO SAVE EFFECT ---
  useEffect(() => {
    // Only save if:
    // 1. User is logged in
    // 2. Initial data load is complete (to prevent overwriting DB with empty/default state on mount)
    if (user && dataLoaded) {
        const timer = setTimeout(() => {
            saveUserGoals(user.uid, goals);
        }, 1000); // Debounce saves by 1 second
        return () => clearTimeout(timer);
    }
  }, [goals, user, dataLoaded]);


  const toggleKR = (id: string) => {
    setExpandedKRs(prev => 
      prev.includes(id) ? prev.filter(kId => kId !== id) : [...prev, id]
    );
  };

  const generateId = () => Math.random().toString(36).substr(2, 9);

  // --- AI GENERATION ---
  const handleAIGeneration = async () => {
    if (!aiPrompt.trim()) return;
    setIsGenerating(true);
    setGeneratedGoal(null);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        const systemPrompt = `
        You are an expert OKR planner. 
        Create a structured Goal with Key Results and Initiatives based on the user's request.
        Return ONLY valid JSON.
        The JSON structure must match this TypeScript interface:
        
        interface Goal {
            title: string;
            keyResults: {
                title: string;
                weight: number; // Sum of weights should ideally be 100, but roughly distributed is fine.
                initiatives: {
                    title: string;
                    dueDate: string; // YYYY-MM-DD format, roughly 1-3 months from now
                    priority: number; // 1-5
                    status: 'Pending';
                }[];
            }[];
        }
        
        Do not wrap in markdown code blocks. Just return the raw JSON object.
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash", 
            contents: `User Request: ${aiPrompt}`,
            config: {
                systemInstruction: systemPrompt
            }
        });
        
        const responseText = response.text;
        
        if (!responseText) {
            throw new Error("No response from AI");
        }

        const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsedData = JSON.parse(cleanJson);

        // Hydrate with IDs
        const hydratedGoal: Goal = {
            id: generateId(),
            title: parsedData.title,
            keyResults: parsedData.keyResults.map((kr: any) => ({
                id: generateId(),
                title: kr.title,
                weight: kr.weight,
                initiatives: kr.initiatives.map((init: any) => ({
                    id: generateId(),
                    title: init.title,
                    dueDate: init.dueDate,
                    priority: init.priority,
                    status: 'Pending'
                }))
            }))
        };

        setGeneratedGoal(hydratedGoal);
    } catch (error) {
        console.error("AI Generation Error:", error);
        alert("Failed to generate goal. Please try again.");
    } finally {
        setIsGenerating(false);
    }
  };

  const confirmAIGoal = () => {
      if (generatedGoal) {
          setGoals([...goals, generatedGoal]);
          setModalState(DEFAULT_MODAL_STATE);
          setAiPrompt('');
          setGeneratedGoal(null);
          setAiTab('MANUAL');
      }
  };


  // --- CRUD HELPERS (Open Modals) ---

  const openCreateGoal = () => {
    setModalState({
      isOpen: true,
      type: 'GOAL',
      mode: 'CREATE',
      data: { title: '' }
    });
    setAiTab('MANUAL'); 
    setGeneratedGoal(null);
  };

  const openEditGoal = (goal: Goal) => {
    setModalState({
      isOpen: true,
      type: 'GOAL',
      mode: 'EDIT',
      goalId: goal.id,
      data: { title: goal.title }
    });
  };

  const openCreateKR = (goalId: string) => {
    setModalState({
      isOpen: true,
      type: 'KR',
      mode: 'CREATE',
      goalId,
      data: { title: '', weight: 10 }
    });
  };

  const openEditKR = (goalId: string, kr: KeyResult) => {
    setModalState({
      isOpen: true,
      type: 'KR',
      mode: 'EDIT',
      goalId,
      krId: kr.id,
      data: { title: kr.title, weight: kr.weight }
    });
  };

  const openCreateInitiative = (goalId: string, krId: string) => {
    setModalState({
      isOpen: true,
      type: 'INITIATIVE',
      mode: 'CREATE',
      goalId,
      krId,
      data: { 
        title: '', 
        dueDate: new Date().toISOString().split('T')[0], 
        priority: 3 
      }
    });
  };

  const openEditInitiative = (goalId: string, krId: string, init: Initiative) => {
    setModalState({
      isOpen: true,
      type: 'INITIATIVE',
      mode: 'EDIT',
      goalId,
      krId,
      initId: init.id,
      data: { 
        title: init.title, 
        dueDate: init.dueDate, 
        priority: init.priority 
      }
    });
  };

  // --- SAVE HANDLER ---

  const handleSave = () => {
    const { type, mode, data, goalId, krId, initId } = modalState;

    if (!data.title.trim()) {
      alert("Title is required");
      return;
    }

    if (type === 'GOAL') {
      if (mode === 'CREATE') {
        const newGoal: Goal = {
          id: generateId(),
          title: data.title,
          keyResults: []
        };
        setGoals([...goals, newGoal]);
      } else if (mode === 'EDIT' && goalId) {
        setGoals(goals.map(g => g.id === goalId ? { ...g, title: data.title } : g));
      }
    }

    if (type === 'KR' && goalId) {
      if (mode === 'CREATE') {
        const newKR: KeyResult = {
          id: generateId(),
          title: data.title,
          weight: data.weight || 0,
          initiatives: []
        };
        setGoals(goals.map(g => g.id === goalId ? { ...g, keyResults: [...g.keyResults, newKR] } : g));
      } else if (mode === 'EDIT' && krId) {
        setGoals(goals.map(g => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            keyResults: g.keyResults.map(kr => kr.id === krId ? { ...kr, title: data.title, weight: data.weight || 0 } : kr)
          };
        }));
      }
    }

    if (type === 'INITIATIVE' && goalId && krId) {
      if (mode === 'CREATE') {
        const newInit: Initiative = {
          id: generateId(),
          title: data.title,
          dueDate: data.dueDate || new Date().toISOString().split('T')[0],
          priority: data.priority || 3,
          status: 'Pending'
        };
        setGoals(goals.map(g => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            keyResults: g.keyResults.map(kr => {
              if (kr.id !== krId) return kr;
              return { ...kr, initiatives: [...kr.initiatives, newInit] };
            })
          };
        }));
      } else if (mode === 'EDIT' && initId) {
         setGoals(goals.map(g => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            keyResults: g.keyResults.map(kr => {
              if (kr.id !== krId) return kr;
              return { 
                ...kr, 
                initiatives: kr.initiatives.map(i => i.id === initId ? { 
                  ...i, 
                  title: data.title,
                  dueDate: data.dueDate || i.dueDate,
                  priority: data.priority || i.priority
                } : i) 
              };
            })
          };
        }));
      }
    }

    setModalState(DEFAULT_MODAL_STATE);
  };

  // --- DIRECT EDIT HANDLERS (Inline) ---
  const updateInitiativeDate = (goalId: string, krId: string, initId: string, newDate: string) => {
    setGoals(goals.map(g => {
        if (g.id === goalId) {
          return {
            ...g,
            keyResults: g.keyResults.map(kr => {
              if (kr.id === krId) {
                return { 
                    ...kr, 
                    initiatives: kr.initiatives.map(i => i.id === initId ? { ...i, dueDate: newDate } : i)
                };
              }
              return kr;
            })
          };
        }
        return g;
    }));
  };

  // --- DELETE HANDLERS ---
  const deleteGoal = (goalId: string) => {
    if (window.confirm("Are you sure you want to delete this Goal?")) {
      setGoals(goals.filter(g => g.id !== goalId));
    }
  };

  const deleteKeyResult = (goalId: string, krId: string) => {
     if (window.confirm("Delete this Key Result?")) {
        setGoals(goals.map(g => {
            if (g.id === goalId) {
                return { ...g, keyResults: g.keyResults.filter(kr => kr.id !== krId) };
            }
            return g;
        }));
     }
  };

  const deleteInitiative = (goalId: string, krId: string, initId: string) => {
    setGoals(goals.map(g => {
        if (g.id === goalId) {
          return {
            ...g,
            keyResults: g.keyResults.map(kr => {
              if (kr.id === krId) {
                return { ...kr, initiatives: kr.initiatives.filter(i => i.id !== initId) };
              }
              return kr;
            })
          };
        }
        return g;
    }));
  };

  // --- PRIORITY/STATUS HANDLERS (Direct Table Action) ---

  const changePriority = (goalId: string, krId: string, initId: string, newPriority: number) => {
    setGoals(goals.map(g => {
        if (g.id === goalId) {
          return {
            ...g,
            keyResults: g.keyResults.map(kr => {
              if (kr.id === krId) {
                return { 
                    ...kr, 
                    initiatives: kr.initiatives.map(i => i.id === initId ? { ...i, priority: newPriority } : i)
                };
              }
              return kr;
            })
          };
        }
        return g;
    }));
  };

  const cycleStatus = (goalId: string, krId: string, initId: string) => {
    setGoals(prevGoals => prevGoals.map(goal => {
        if (goal.id !== goalId) return goal;

        const newKRs = goal.keyResults.map(kr => {
            if (kr.id !== krId) return kr;
            
            const newInits = kr.initiatives.map(init => {
                if (init.id !== initId) return init;
                
                let nextStatus: Status = 'Pending';
                if (init.status === 'Pending') nextStatus = 'In Progress';
                else if (init.status === 'In Progress') nextStatus = 'Done';
                else if (init.status === 'Done') nextStatus = 'Pending';
                
                return { ...init, status: nextStatus };
            });
            return { ...kr, initiatives: newInits };
        });
        return { ...goal, keyResults: newKRs };
    }));
  };

  // --- ICONS ---
  const EditIcon = <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>;
  const TrashIcon = <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;

  if (isFetching) {
      return (
          <div className="w-full h-64 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                  <p className="text-sm text-gray-400">Loading your goals...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-4 space-y-12 pb-20">
      
      {/* --- MODAL --- */}
      <Modal
        isOpen={modalState.isOpen}
        title={`${modalState.mode === 'CREATE' ? 'New' : 'Edit'} ${modalState.type === 'KR' ? 'Key Result' : modalState.type === 'INITIATIVE' ? 'Initiative' : 'Goal'}`}
        onClose={() => setModalState(DEFAULT_MODAL_STATE)}
        onSave={modalState.type === 'GOAL' && aiTab === 'AI' ? undefined : handleSave} // Hide save button for AI mode, as it has custom confirm
        footer={modalState.type === 'GOAL' && modalState.mode === 'CREATE' ? (
             <div className="w-full">
                 {aiTab === 'AI' ? (
                     <div className="flex justify-between w-full gap-3">
                         <Button variant="secondary" onClick={() => setModalState(DEFAULT_MODAL_STATE)}>Cancel</Button>
                         {generatedGoal ? (
                            <Button variant="primary" onClick={confirmAIGoal}>Confirm & Add Goal</Button>
                         ) : (
                            <Button variant="primary" onClick={handleAIGeneration} isLoading={isGenerating}>Generate Plan</Button>
                         )}
                     </div>
                 ) : (
                    <div className="flex justify-end gap-3 w-full">
                        <Button variant="secondary" onClick={() => setModalState(DEFAULT_MODAL_STATE)}>Cancel</Button>
                        <Button variant="primary" onClick={handleSave}>Create Goal</Button>
                    </div>
                 )}
             </div>
        ) : undefined}
      >
        {/* GOAL CREATION TABS */}
        {modalState.type === 'GOAL' && modalState.mode === 'CREATE' ? (
            <div className="space-y-4">
                <div className="flex gap-2 p-1 bg-black/40 rounded-lg border border-white/10 mb-4">
                    <button 
                        onClick={() => setAiTab('MANUAL')}
                        className={`flex-1 py-2 px-4 rounded text-sm font-medium transition-all ${aiTab === 'MANUAL' ? 'bg-white text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}
                    >
                        Manual Entry
                    </button>
                    <button 
                         onClick={() => setAiTab('AI')}
                         className={`flex-1 py-2 px-4 rounded text-sm font-medium transition-all flex items-center justify-center gap-2 ${aiTab === 'AI' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        AI Generator
                    </button>
                </div>

                {aiTab === 'MANUAL' ? (
                    <Input 
                        label="Goal Title" 
                        value={modalState.data.title} 
                        onChange={(e) => setModalState({ ...modalState, data: { ...modalState.data, title: e.target.value } })}
                        autoFocus
                    />
                ) : (
                    <div className="space-y-4">
                         {!generatedGoal && (
                             <>
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-300 mb-1 ml-1">Describe your goal</label>
                                    <textarea 
                                        className="w-full pl-4 pr-4 py-3 bg-black/40 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all duration-200 min-h-[120px]"
                                        placeholder="e.g., I want to launch a mobile app for our ecommerce store by next quarter..."
                                        value={aiPrompt}
                                        onChange={(e) => setAiPrompt(e.target.value)}
                                    />
                                </div>
                             </>
                         )}

                         {generatedGoal && (
                             <div className="bg-white/5 border border-white/10 rounded-xl p-4 animate-fadeIn">
                                 <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
                                     <h4 className="text-white font-bold">{generatedGoal.title}</h4>
                                     <span className="text-xs text-green-400 font-mono">PLAN GENERATED</span>
                                 </div>
                                 <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar">
                                     {generatedGoal.keyResults.map((kr, idx) => (
                                         <div key={idx} className="bg-black/30 p-3 rounded-lg">
                                             <div className="flex justify-between text-sm text-gray-200 font-semibold">
                                                 <span>{kr.title}</span>
                                                 <span className="text-gray-500">{kr.weight}%</span>
                                             </div>
                                             <ul className="mt-2 space-y-1">
                                                 {kr.initiatives.map((init, iIdx) => (
                                                     <li key={iIdx} className="text-xs text-gray-400 flex items-center gap-2">
                                                         <span className="w-1 h-1 bg-blue-500 rounded-full"></span>
                                                         {init.title}
                                                     </li>
                                                 ))}
                                             </ul>
                                         </div>
                                     ))}
                                 </div>
                                 <div className="mt-4 flex justify-end">
                                     <button 
                                        onClick={() => setGeneratedGoal(null)}
                                        className="text-xs text-gray-400 hover:text-white underline"
                                     >
                                         Discard and Try Again
                                     </button>
                                 </div>
                             </div>
                         )}
                    </div>
                )}
            </div>
        ) : (
            // STANDARD FORM FOR OTHER MODES
            <>
                <Input 
                    label="Title" 
                    value={modalState.data.title} 
                    onChange={(e) => setModalState({ ...modalState, data: { ...modalState.data, title: e.target.value } })}
                    autoFocus
                />
                
                {modalState.type === 'KR' && (
                <Input 
                        label="Weight (%)" 
                        type="number"
                        min="1"
                        max="100"
                        value={modalState.data.weight} 
                        onChange={(e) => setModalState({ ...modalState, data: { ...modalState.data, weight: parseInt(e.target.value) || 0 } })}
                    />
                )}

                {modalState.type === 'INITIATIVE' && (
                    <div className="space-y-4">
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-300 mb-1 ml-1">Due Date</label>
                            <input 
                                type="date"
                                className="w-full pl-4 pr-4 py-3 bg-black/40 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-all duration-200"
                                value={modalState.data.dueDate}
                                onChange={(e) => setModalState({ ...modalState, data: { ...modalState.data, dueDate: e.target.value } })}
                            />
                        </div>
                        {/* Priority Selector for Modal */}
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2 ml-1">Priority</label>
                            <div className="flex gap-2 p-2 bg-black/40 border border-gray-600 rounded-lg w-fit">
                                <PriorityStars 
                                    priority={modalState.data.priority || 3} 
                                    onClick={(r) => setModalState({ ...modalState, data: { ...modalState.data, priority: r } })}
                                />
                                <span className="text-xs text-gray-400 ml-2">({modalState.data.priority})</span>
                            </div>
                        </div>
                    </div>
                )}
            </>
        )}
      </Modal>


      {processedGoals.map((goal) => (
        <div key={goal.id} className="space-y-4">
            {/* GOAL CARD HEADER */}
            <div className="backdrop-blur-xl bg-black/70 border border-white/20 rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-500 to-cyan-400 opacity-80"></div>
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                    <IconButton onClick={() => openEditGoal(goal)} icon={EditIcon} />
                    <IconButton onClick={() => deleteGoal(goal.id)} icon={TrashIcon} danger />
                </div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                        <span className="bg-white/10 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-widest border border-white/20">
                            Goal
                        </span>
                        </div>
                        <h2 className="text-3xl font-bold text-white tracking-tight">{goal.title}</h2>
                        <p className="text-gray-400 text-sm mt-1">Target Completion: Dec 31, 2023</p>
                    </div>
                    <div className="flex items-center gap-6 w-full md:w-auto bg-black/40 p-4 rounded-xl border border-white/5">
                        <div className="flex flex-col items-end">
                            <span className="text-sm text-gray-400 uppercase tracking-wider font-semibold">Progress</span>
                            <span className="text-4xl font-bold text-white">{goal.progress}%</span>
                        </div>
                        <div className="w-32 hidden md:block">
                            <ProgressBar progress={goal.progress} />
                        </div>
                    </div>
                </div>
            </div>

            {/* KEY RESULTS LIST */}
            <div className="grid gap-4 pl-0 md:pl-4">
                {goal.keyResults.map((kr) => (
                <div key={kr.id} className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl overflow-hidden shadow-lg hover:border-white/20 transition-all duration-300 group/kr">
                    {/* KR ROW */}
                    <div 
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between cursor-pointer hover:bg-white/5 transition-colors gap-4 relative"
                    onClick={() => toggleKR(kr.id)}
                    >
                        {/* LEFT SIDE CONTENT */}
                        <div className="flex items-center gap-4 flex-1">
                            <div className={`p-2 rounded-full bg-white/5 transition-transform duration-200 ${expandedKRs.includes(kr.id) ? 'rotate-90 text-white' : 'text-gray-500'}`}>
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">{kr.title}</h3>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-xs text-cyan-300 font-medium bg-cyan-900/30 px-2 py-0.5 rounded border border-cyan-500/30">KR Weight: {kr.weight}</span>
                                    <span className="text-xs text-gray-500">•</span>
                                    <span className="text-xs text-gray-400">{kr.initiatives.length} Initiatives</span>
                                </div>
                            </div>
                        </div>
                        
                        {/* RIGHT SIDE (Progress + Actions) */}
                        <div className="flex flex-col items-end justify-center gap-2 pl-12 md:pl-0 min-w-[140px]">
                             {/* Progress Bar Container */}
                             <div className="w-full">
                                <div className="flex justify-between text-xs text-gray-400 mb-1">
                                    <span>Completion</span>
                                    <span className="text-white font-bold">{kr.progress}%</span>
                                </div>
                                <ProgressBar progress={kr.progress} />
                            </div>

                             {/* Actions Row (Below Progress Bar) */}
                             <div className="flex gap-1 mt-1 opacity-0 group-hover/kr:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                <IconButton onClick={() => openEditKR(goal.id, kr)} icon={EditIcon} className="scale-90" />
                                <IconButton onClick={() => deleteKeyResult(goal.id, kr.id)} icon={TrashIcon} danger className="scale-90" />
                             </div>
                        </div>
                    </div>

                    {/* INITIATIVES TABLE (EXPANDED) */}
                    {expandedKRs.includes(kr.id) && (
                    <div className="border-t border-white/10 bg-black/20 animate-fadeIn">
                        <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-gray-300">
                            <thead className="bg-white/5 text-gray-400 font-medium uppercase text-xs tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Initiative</th>
                                <th className="px-6 py-4">Due Date</th>
                                <th className="px-6 py-4">Priority</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                            {kr.initiatives.map((init) => (
                                <tr key={init.id} className="hover:bg-white/5 transition-colors group/init">
                                <td className="px-6 py-4 font-medium text-white">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full ${init.status === 'Done' ? 'bg-emerald-400' : init.status === 'In Progress' ? 'bg-blue-400' : 'bg-gray-600'}`}></div>
                                        {init.title}
                                    </div>
                                </td>
                                <td className="px-6 py-4 font-mono text-xs text-gray-400">
                                    <input 
                                        type="date" 
                                        value={init.dueDate}
                                        onChange={(e) => updateInitiativeDate(goal.id, kr.id, init.id, e.target.value)}
                                        className="bg-transparent border-b border-transparent hover:border-white/20 focus:border-white/50 text-gray-400 focus:text-white outline-none w-[110px] transition-colors pb-0.5 [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                                    />
                                </td>
                                <td className="px-6 py-4">
                                    <PriorityStars 
                                        priority={init.priority} 
                                        onClick={(rating) => changePriority(goal.id, kr.id, init.id, rating)}
                                    />
                                </td>
                                <td className="px-6 py-4">
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            cycleStatus(goal.id, kr.id, init.id);
                                        }} 
                                        className="focus:outline-none hover:scale-105 transition-transform"
                                    >
                                        <StatusBadge status={init.status} />
                                    </button>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-1 opacity-50 group-hover/init:opacity-100 transition-opacity">
                                        <IconButton onClick={() => openEditInitiative(goal.id, kr.id, init)} icon={EditIcon} />
                                        <IconButton onClick={() => deleteInitiative(goal.id, kr.id, init.id)} icon={TrashIcon} danger />
                                    </div>
                                </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                        </div>
                        <div 
                            className="px-6 py-3 bg-white/5 flex justify-center cursor-pointer hover:bg-white/10 transition-colors text-gray-400 hover:text-white border-t border-white/5"
                            onClick={() => openCreateInitiative(goal.id, kr.id)}
                        >
                            <span className="text-xs font-semibold flex items-center gap-2 uppercase tracking-wider">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                                Add Initiative
                            </span>
                        </div>
                    </div>
                    )}
                </div>
                ))}
            </div>

            <div className="pl-0 md:pl-4 pt-2">
                 <button 
                    onClick={() => openCreateKR(goal.id)}
                    className="w-full py-3 rounded-xl border border-dashed border-white/20 text-gray-300 hover:text-white hover:border-white/50 hover:bg-white/5 transition-all text-sm font-semibold flex items-center justify-center gap-2"
                 >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Add Key Result to {goal.title}
                 </button>
            </div>
        </div>
      ))}
        
      {/* FLOATING ACTION BUTTON */}
      <button 
        onClick={openCreateGoal}
        className="fixed bottom-8 right-8 z-50 flex items-center justify-center w-16 h-16 bg-white text-black rounded-full shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:shadow-[0_0_40px_rgba(255,255,255,0.4)] hover:scale-105 transition-all duration-300 group"
        title="Create Goal with AI"
      >
        <svg className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        <span className="absolute right-full mr-4 bg-white/10 backdrop-blur-md px-3 py-1 rounded-lg text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
            Create Goal
        </span>
      </button>

    </div>
  );
};

export default GoalTracker;