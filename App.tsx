
import React, { useState, useEffect, useRef } from 'react';
import { analyzeFridgeImage, speakText } from './services/geminiService';
import { Recipe, Ingredient, AnalysisResult, DietaryRestriction } from './types';
import { 
  CameraIcon, 
  ShoppingCartIcon, 
  FunnelIcon, 
  ArrowLeftIcon, 
  SpeakerWaveIcon, 
  CheckCircleIcon, 
  PlusIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

// The aistudio property on the window object is already defined globally by the environment as AIStudio.
// We remove the redundant declaration to fix type conflict and modifier errors.

const App: React.FC = () => {
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [detectedIngredients, setDetectedIngredients] = useState<string[]>([]);
  const [shoppingList, setShoppingList] = useState<string[]>([]);
  const [dietary, setDietary] = useState<DietaryRestriction>(DietaryRestriction.NONE);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      setApiKeyReady(hasKey);
    }
  };

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setApiKeyReady(true);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const result = await analyzeFridgeImage(base64, dietary);
          setRecipes(result.recipes);
          setDetectedIngredients(result.detectedIngredients);
        } catch (err: any) {
          if (err.message?.includes("Requested entity was not found")) {
            setApiKeyReady(false);
            setError("API key issue. Please re-select your key.");
          } else {
            setError("Failed to analyze fridge. Please try again.");
          }
        }
        setLoading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError("Failed to process image.");
      setLoading(false);
    }
  };

  const addToShoppingList = (ingredient: string) => {
    if (!shoppingList.includes(ingredient)) {
      setShoppingList([...shoppingList, ingredient]);
    }
  };

  const removeFromShoppingList = (ingredient: string) => {
    setShoppingList(shoppingList.filter(item => item !== ingredient));
  };

  const startCooking = (recipe: Recipe) => {
    setActiveRecipe(recipe);
    setCurrentStepIndex(0);
    speakText(`Starting to cook ${recipe.name}. Step 1: ${recipe.steps[0]}`);
  };

  const nextStep = () => {
    if (activeRecipe && currentStepIndex < activeRecipe.steps.length - 1) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      speakText(`Step ${nextIndex + 1}: ${activeRecipe.steps[nextIndex]}`);
    }
  };

  const prevStep = () => {
    if (activeRecipe && currentStepIndex > 0) {
      const prevIndex = currentStepIndex - 1;
      setCurrentStepIndex(prevIndex);
      speakText(`Step ${prevIndex + 1}: ${activeRecipe.steps[prevIndex]}`);
    }
  };

  if (!apiKeyReady) {
    return (
      <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 text-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <ShoppingCartIcon className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">FridgeChef AI</h1>
          <p className="text-gray-600 mb-8">
            To use the advanced fridge analysis and high-quality cooking suggestions, please select your Google AI Studio API key.
          </p>
          <button 
            onClick={handleSelectKey}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-lg shadow-emerald-200"
          >
            Select API Key
          </button>
          <p className="mt-4 text-sm text-gray-400">
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline">Billing Documentation</a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar - Mobile: Top, Desktop: Left */}
      <aside className="w-full md:w-80 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-6 flex flex-col gap-8 sticky top-0 md:h-screen overflow-y-auto z-10">
        <div>
          <h1 className="text-2xl font-bold text-emerald-600 flex items-center gap-2 mb-2 font-outfit">
            <ShoppingCartIcon className="w-8 h-8" />
            FridgeChef
          </h1>
          <p className="text-sm text-slate-500">Your AI Culinary Assistant</p>
        </div>

        {/* Dietary Filters */}
        <div>
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <FunnelIcon className="w-4 h-4" /> Dietary Preferences
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.values(DietaryRestriction).map(rest => (
              <button
                key={rest}
                onClick={() => setDietary(rest)}
                className={`text-xs font-medium py-2 px-3 rounded-lg border transition-all ${
                  dietary === rest 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' 
                    : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'
                }`}
              >
                {rest}
              </button>
            ))}
          </div>
        </div>

        {/* Detected Ingredients */}
        {detectedIngredients.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">In Your Fridge</h3>
            <div className="flex flex-wrap gap-2">
              {detectedIngredients.map(ing => (
                <span key={ing} className="bg-emerald-50 text-emerald-700 text-[10px] px-2 py-1 rounded-full border border-emerald-100 font-medium">
                  {ing}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Shopping List */}
        <div className="mt-auto pt-8">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex justify-between">
            Shopping List
            <span className="bg-emerald-100 text-emerald-600 px-2 rounded-full text-[10px]">{shoppingList.length}</span>
          </h3>
          <div className="space-y-2">
            {shoppingList.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No missing items yet.</p>
            ) : (
              shoppingList.map(item => (
                <div key={item} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100 group">
                  <span className="text-sm text-slate-700">{item}</span>
                  <button 
                    onClick={() => removeFromShoppingList(item)}
                    className="text-slate-300 hover:text-red-500 transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-10 relative">
        {!activeRecipe ? (
          <div className="max-w-5xl mx-auto">
            {/* Header / Upload */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-8 md:p-12 text-white mb-10 shadow-2xl relative overflow-hidden">
              <div className="relative z-10 max-w-lg">
                <h2 className="text-4xl font-bold mb-4 font-outfit">Snap a Photo of Your Fridge</h2>
                <p className="text-emerald-50 mb-8 text-lg">Our AI will detect ingredients and suggest delicious recipes based on what's available.</p>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="flex items-center justify-center gap-3 bg-white text-emerald-700 font-bold py-4 px-8 rounded-2xl hover:bg-emerald-50 transition-all shadow-xl disabled:opacity-50"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <CameraIcon className="w-6 h-6" />
                    )}
                    {loading ? 'Analyzing...' : 'Upload or Snap'}
                  </button>
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>
              
              {/* Decorative elements */}
              <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
              <div className="absolute right-10 top-10 opacity-20 hidden md:block">
                <ShoppingCartIcon className="w-48 h-48" />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl mb-8 flex items-center gap-3">
                <XMarkIcon className="w-5 h-5" />
                {error}
              </div>
            )}

            {/* Recipes Grid */}
            {recipes.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-slate-800 mb-6 font-outfit">Suggested Recipes</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recipes.map(recipe => (
                    <div key={recipe.id} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all group flex flex-col">
                      <div className="h-40 bg-slate-100 relative overflow-hidden">
                        <img 
                          src={`https://picsum.photos/seed/${recipe.id}/400/300`} 
                          alt={recipe.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-lg">
                          {recipe.calories} kcal
                        </div>
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-xl font-bold text-slate-800 leading-tight">{recipe.name}</h3>
                          <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md ${
                            recipe.difficulty === 'Easy' ? 'bg-green-50 text-green-600' : 
                            recipe.difficulty === 'Medium' ? 'bg-orange-50 text-orange-600' : 
                            'bg-red-50 text-red-600'
                          }`}>
                            {recipe.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 line-clamp-2 mb-4">{recipe.description}</p>
                        
                        <div className="flex items-center gap-4 text-xs text-slate-400 mb-6">
                          <span className="flex items-center gap-1 font-medium">⏱ {recipe.prepTime}</span>
                          <span className="flex items-center gap-1 font-medium">🥗 {recipe.ingredients.length} items</span>
                        </div>

                        <button 
                          onClick={() => startCooking(recipe)}
                          className="w-full mt-auto bg-slate-900 hover:bg-emerald-600 text-white font-bold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-slate-200"
                        >
                          Start Cooking
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Step-by-Step Cooking Mode */
          <div className="max-w-4xl mx-auto h-full flex flex-col">
            <button 
              onClick={() => setActiveRecipe(null)}
              className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 mb-8 transition-colors group"
            >
              <div className="p-2 bg-white rounded-xl shadow-sm group-hover:bg-emerald-50">
                <ArrowLeftIcon className="w-5 h-5" />
              </div>
              <span className="font-semibold">Back to recipes</span>
            </button>

            <div className="flex-1 bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col border border-slate-100">
              {/* Progress bar */}
              <div className="h-2 bg-slate-100">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-500 ease-out"
                  style={{ width: `${((currentStepIndex + 1) / activeRecipe.steps.length) * 100}%` }}
                />
              </div>

              <div className="p-8 md:p-12 flex-1 flex flex-col md:flex-row gap-12 overflow-y-auto">
                {/* Left Side: Recipe Info & Ingredients */}
                <div className="md:w-1/3 flex flex-col">
                  <h2 className="text-4xl font-bold text-slate-900 mb-6 font-outfit">{activeRecipe.name}</h2>
                  
                  <div className="mb-10">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Ingredients</h3>
                    <ul className="space-y-3">
                      {activeRecipe.ingredients.map((ing, idx) => (
                        <li key={idx} className="flex items-center justify-between text-slate-700">
                          <div className="flex items-center gap-3">
                            {ing.isMissing ? (
                              <div className="w-2 h-2 rounded-full bg-red-400" />
                            ) : (
                              <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
                            )}
                            <span className={`text-sm ${ing.isMissing ? 'text-slate-400 italic' : 'font-medium'}`}>
                              {ing.name}
                            </span>
                          </div>
                          {ing.isMissing && (
                            <button 
                              onClick={() => addToShoppingList(ing.name)}
                              className="p-1 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors"
                              title="Add to shopping list"
                            >
                              <PlusIcon className="w-5 h-5" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto p-6 bg-emerald-50 rounded-3xl border border-emerald-100">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                        <SpeakerWaveIcon className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-emerald-800 uppercase tracking-tight">Hands-Free Mode</p>
                        <p className="text-[10px] text-emerald-600">Audio feedback enabled</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Large Steps */}
                <div className="flex-1 flex flex-col justify-center min-h-[400px]">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="text-emerald-600 font-bold font-outfit text-2xl">Step {currentStepIndex + 1}</span>
                    <span className="text-slate-300">/ {activeRecipe.steps.length}</span>
                  </div>
                  <h3 className="text-3xl md:text-5xl font-bold text-slate-800 leading-tight md:leading-tight mb-12">
                    {activeRecipe.steps[currentStepIndex]}
                  </h3>

                  <div className="flex items-center gap-6 mt-auto">
                    <button 
                      onClick={prevStep}
                      disabled={currentStepIndex === 0}
                      className="flex-1 py-5 px-8 rounded-2xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button 
                      onClick={nextStep}
                      disabled={currentStepIndex === activeRecipe.steps.length - 1}
                      className="flex-[2] py-5 px-8 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {currentStepIndex === activeRecipe.steps.length - 1 ? 'Finish' : 'Next Step'}
                    </button>
                    <button 
                      onClick={() => speakText(activeRecipe.steps[currentStepIndex])}
                      className="p-5 rounded-2xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
                    >
                      <SpeakerWaveIcon className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Button for Shopping List on Mobile */}
      <button 
        className="md:hidden fixed bottom-6 right-6 w-16 h-16 bg-emerald-600 text-white rounded-full shadow-2xl flex items-center justify-center z-50 hover:scale-110 transition-transform"
        onClick={() => {
           // On mobile, this could toggle a sheet or just scroll to top sidebar
           window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        <ShoppingCartIcon className="w-8 h-8" />
        {shoppingList.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-6 h-6 rounded-full flex items-center justify-center border-2 border-white font-bold">
            {shoppingList.length}
          </span>
        )}
      </button>
    </div>
  );
};

export default App;
