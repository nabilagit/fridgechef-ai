
export interface Ingredient {
  name: string;
  isMissing: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  prepTime: string;
  calories: number;
  ingredients: Ingredient[];
  steps: string[];
  description: string;
}

export interface AnalysisResult {
  detectedIngredients: string[];
  recipes: Recipe[];
}

export enum DietaryRestriction {
  NONE = 'None',
  VEGETARIAN = 'Vegetarian',
  KETO = 'Keto',
  VEGAN = 'Vegan',
  GLUTEN_FREE = 'Gluten-Free',
  PALEO = 'Paleo'
}
