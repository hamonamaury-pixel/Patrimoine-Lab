import { evaluateClient } from '../public/lib/engine.mjs';

// Used only in automated tests. Never a production substitute for an LLM.
export function fakeProvider(client) {
  const calls = [];
  const provider = {
    model: 'test-double-not-a-language-model', calls,
    health: async () => ({available:true, modelDigest:'test-digest'}),
    async json(input) {
      calls.push(input);
      const data = input.schema.properties.opening ? {
        opening:'Je souhaite discuter de mes projets.',
        exchanges: [0,1,2].map(() => ({question:'Quel est votre objectif ?', answer:'Mon dossier contient les montants.', factRefs:['assets.liquidSavings']}))
      } : {
        summary:'Réponse de test, sans IA.',
        findings:[{claim:'Les montants sont renseignés.',factRefs:['assets.liquidSavings'],severity:'information'}],
        proposals:evaluateClient(client).goals.map(g=>({
          goalId:g.goalId, profile:g.status==='goal_review_required'?'Objectif à revoir':g.status==='clarification_required'?'À clarifier':g.profile,
          reason:'Vérification technique.'
        })),
        questions:[]
      };
      return {data,elapsedMs:1,tokens:0};
    }
  };
  return provider;
}
