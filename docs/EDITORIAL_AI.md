# Assistant éditorial IA

## Ce que fait la première version

Depuis les formulaires admin Blog et Newsletter, un éditeur peut demander un brouillon en français, anglais et allemand. Il est injecté dans le formulaire existant pour relecture et modification.

- L’assistant Blog propose titre, extrait, article Markdown, métadonnées SEO, catégorie et une piste visuelle. L’image doit être choisie/téléversée manuellement.
- L’assistant Newsletter propose objet, pré-en-tête, titre, contenu HTML simple, CTA libellé et note de bas de page. Les pièces jointes et l’URL CTA existante sont conservées par l’éditeur.
- Une confirmation est demandée avant de remplacer du texte présent. Les brouillons générés ne sont ni enregistrés, ni publiés, ni envoyés automatiquement.
- L’assistant ne lit pas le web en direct. Pour un sujet d’actualité allemande, fournir dans les notes les faits et liens vérifiés. Relire les faits, les traductions, les liens, l’image et le ciblage avant toute publication ou envoi.
- Les adresses des abonnés, listes et données personnelles ne sont jamais envoyées au modèle.

## Configuration

Configurer côté serveur, dans l’environnement de développement ou de production :

```env
EDITORIAL_AI_PROVIDER=openai
OPENAI_API_KEY=...
OPENAI_CONTENT_MODEL=gpt-4o-mini
```

Ou avec Anthropic :

```env
EDITORIAL_AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_CONTENT_MODEL=claude-haiku-5-5
```

`OPENAI_CONTENT_MODEL` et `ANTHROPIC_CONTENT_MODEL` sont facultatifs. Les clés API ne doivent jamais être exposées dans une variable `NEXT_PUBLIC_*`, commit, ou envoyées au navigateur. Les API sont facturées séparément des abonnements ChatGPT et Claude. Définir un budget/plafond d’utilisation dans la console du fournisseur.

L’endpoint `/api/admin/content-assistant` exige la permission `blog:write` pour un article ou `newsletter_campaigns:write` pour une campagne, limite l’entrée et applique un plafond de huit générations par fenêtre de dix minutes et par IP. Il n’accepte que les tâches article et newsletter prévues.

## Extension future

La recherche d’actualité avec sources, la détection des nouveaux articles/PDF, la création automatique des brouillons persistés, les alertes dans l’admin et tout envoi programmé sont hors du premier incrément. Ajouter ces fonctions avec sources vérifiables, journal d’audit, anti-doublon et approbation explicite; ne jamais activer l’envoi autonome par défaut.
