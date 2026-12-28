# Assistant éditorial IA

## Ce que fait la première version

Depuis les formulaires admin Blog et Newsletter, un éditeur peut demander un brouillon en français, anglais et allemand. Il est injecté dans le formulaire existant pour relecture et modification.

- L’assistant Blog propose titre, extrait, article Markdown, métadonnées SEO, catégorie et une piste visuelle. L’image doit être choisie/téléversée manuellement.
- L’assistant Newsletter propose objet, pré-en-tête, titre, contenu HTML simple, CTA libellé et note de bas de page. Les pièces jointes et l’URL CTA existante sont conservées par l’éditeur.
- Une confirmation est demandée avant de remplacer du texte présent. Les brouillons générés ne sont ni enregistrés, ni publiés, ni envoyés automatiquement.
- L’assistant ne lit pas le web en direct. Pour un sujet d’actualité allemande, fournir dans les notes les faits et liens vérifiés. Relire les faits, les traductions, les liens, l’image et le ciblage avant toute publication ou envoi.
- Les adresses des abonnés, listes et données personnelles ne sont jamais envoyées au modèle.

## Assistant combiné « Assistant éditorial »

La page `/admin/editorial` lance en une action la création de deux propositions depuis un axe commun :

- un article Blog FR/EN/DE, non publié, avec une image de couverture générée ;
- une campagne Newsletter FR/EN/DE, à l’état `draft`, avec une image de campagne générée.

Les images sont sauvegardées dans la médiathèque et associées aux brouillons. La rédaction utilise le fournisseur choisi par `EDITORIAL_AI_PROVIDER` ; la génération d’images utilise l’API OpenAI Images. Si un visuel échoue, les brouillons sont tout de même créés quand c’est possible et l’interface affiche un avertissement. Une réussite partielle est donc possible.

Le flux exige `blog:write`, `newsletter_campaigns:write` et `media:write`, et limite cette génération combinée à trois lancements par fenêtre de dix minutes et par IP. La page affiche les liens de relecture. Elle ne publie jamais un article, n’envoie jamais une campagne et ne transmet aucune liste/email d’abonné au modèle. Vérifier les faits et sources, les textes des trois langues, le CTA et les visuels avant les actions manuelles de publication ou d’envoi.

Comme il s’agit d’une nouvelle campagne, aucune pièce jointe n’est ajoutée automatiquement ; l’image générée et le CTA fourni sont associés au brouillon. Compléter les pièces jointes et les autres paramètres dans l’éditeur Newsletter avant envoi. L’assistant ne lit pas le Web en direct : fournir les informations et liens fiables dans les notes.

## Configuration

Configurer côté serveur, dans l’environnement de développement ou de production :

```env
EDITORIAL_AI_PROVIDER=openai
OPENAI_API_KEY=...
OPENAI_CONTENT_MODEL=gpt-4o-mini
OPENAI_IMAGE_MODEL=gpt-image-2.6-flare
```

Ou avec Anthropic :

```env
EDITORIAL_AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_CONTENT_MODEL=claude-haiku-5-5
```

`OPENAI_CONTENT_MODEL`, `ANTHROPIC_CONTENT_MODEL` et `OPENAI_IMAGE_MODEL` sont facultatifs. Le flux combiné nécessite `OPENAI_API_KEY` même si la rédaction utilise Anthropic, car les images sont produites via l’API OpenAI. Les clés API ne doivent jamais être exposées dans une variable `NEXT_PUBLIC_*`, commit, ou envoyées au navigateur. Les API sont facturées séparément des abonnements ChatGPT et Claude. Définir un budget/plafond d’utilisation dans la console du fournisseur.

L’endpoint `/api/admin/content-assistant` exige la permission `blog:write` pour un article ou `newsletter_campaigns:write` pour une campagne et limite à huit générations par fenêtre de dix minutes et par IP. L’endpoint `/api/admin/editorial` exige `blog:write`, `newsletter_campaigns:write` et `media:write`, applique une limite de trois exécutions par fenêtre de dix minutes et crée les brouillons ainsi que les médias associés.

## Limites

La recherche d’actualité avec sources et la détection automatique de nouveaux articles/PDF ne sont pas incluses. Toute évolution de ces fonctions doit conserver les sources vérifiables, l’approbation humaine explicite et l’absence d’envoi autonome par défaut.
