# Bounded Host MCP

Français · [English](README.md)

Un petit serveur MCP local qui donne à un assistant une vue strictement limitée d'une machine Linux : charge CPU, mémoire, capacité du système de fichiers racine et, en option, état de services explicitement autorisés. Son objectif n'est pas de tout surveiller, mais de ne divulguer que les observations minimales nécessaires à un contrôle opérationnel élémentaire.

**Statut :** version de développement, non qualifiée pour la production. Le projet est sous [licence MIT](LICENSE). Le package npm est volontairement marqué privé ; la disponibilité du code source n’implique pas sa publication dans un registre de packages.

## Fonctionnalités

- `host_status` : observations numériques bornées, chacune marquée observée ou inconnue.
- `service_status` : facultatif, lit une projection locale d'état fournie par l'opérateur et n'accepte que les identifiants fixés au démarrage. Toute la réponse se limite à un état, sans message brut ni chemin.
- Transport stdio local uniquement. Aucun serveur HTTP, shell, outil de lecture arbitraire, contrôle de service, API Docker, identifiant distant, télémétrie, appel réseau à l'exécution ou alerte automatique.

Un état de service est une observation issue d'un producteur local de confiance, pas une preuve de santé applicative. Inconnu, obsolète et en échec ne signifient jamais en bonne santé. Le serveur ne crée pas cette projection et n'en certifie pas l'origine. La mesure CPU est une moyenne de charge, pas un pourcentage ; la concurrence disponible est celle rapportée par Node. La mémoire libre est celle rapportée par l'OS, pas Linux MemAvailable. Le disque couvre le système de fichiers monté sur `/` vu par le processus, pas tous les montages. Un conteneur peut avoir une vue différente.

## Démarrage rapide

Linux et Node 24 (24.24.0 est la version qualifiée), avec un compte non privilégié. Node 22 et les autres versions d'exécution ne sont pas qualifiés pour ce candidat. Utiliser une copie source vérifiée, examiner son contenu et son lockfile, puis installer les dépendances épinglées :

```sh
npm ci --ignore-scripts
npm test
```

Ajouter le serveur stdio local à un client MCP prenant en charge le protocole historique 2025, en adaptant les chemins de l'exécutable et du dépôt :

```json
{
  "mcpServers": {
    "bounded-host": {
      "command": "node",
      "args": ["/absolute/path/to/checkout/src/main.mjs"]
    }
  }
}
```

L'exemple n'est lié à aucun client hébergé. Vérifier la découverte, les appels d'outils et l'utilisateur réel du processus. Sans configuration, seul `host_status` est exposé. Root est refusé. Ce projet ne réalise aucune installation ou inscription automatique.

### États de services optionnels

Choisir des identifiants courts et génériques, ainsi qu'un fichier local de confiance à chemin absolu, dans la configuration illustrée par [examples/config.json](examples/config.json). Le chemin d'exemple n'est volontairement pas un chemin de déploiement ; il faut désigner votre propre fichier. Lancer avec `--config /absolute/path/to/config.json`. Employer une projection de confiance entretenue par l'opérateur suivant [examples/snapshot.json](examples/snapshot.json). Mettre à jour atomiquement ; la date fictive de l'exemple sera obsolète. Le producteur est hors périmètre et ne doit pas écrire de données privilégiées arbitraires. Utiliser un répertoire de confiance et des fichiers réguliers non modifiables par le groupe ou les autres (p. ex. mode 0600 ou équivalent lecture seule). Au maximum 16 identifiants autorisés, 8 Kio par fichier JSON, fraîcheur de 1 à 600 secondes configurée au démarrage, schéma strict, aucun horodatage futur ni champ supplémentaire. Les liens symboliques du dernier composant sont refusés. Ne pas utiliser de montages réseau, de répertoires parents non fiables ni de fichiers périphériques.

## Tests reproductibles

`npm run test:core` éprouve le cœur sur fixtures sans dépendances MCP. `npm test` lance aussi un véritable client/serveur stdio SDK sur entrées fictives ; il vérifie la découverte, les sorties bornées et les refus d'identifiants, arguments ou opérations non autorisés. Aucun service de production requis. Un rapport de qualification distinct transmis par le mainteneur établit une installation propre du lockfile épinglé sur Linux isolé, Node 24.24.0 et npm 11.21.3, avec un utilisateur non privilégié, sans capacité et avec NoNewPrivs activé. Le lockfile est resté inchangé, les 95 paquets ont été récupérés du registre public et les 9 tests sur fixtures ont réussi. La négociation stdio SDK a été éprouvée pour 2025-11-25, 2025-06-18 et 2024-11-05, avec les refus d’appels et le démarrage limité à l’outil par défaut. Ce rapport couvre précisément ce périmètre, pas une certification indépendante ni la production. La provenance du runtime Node, Node 22, l’exécution réelle sous root et les autres clients MCP ne sont pas qualifiés.

## Périmètre de sécurité

Voir [SECURITY.md](SECURITY.md). Une annotation lecture seule n'est pas un contrôle d'accès ; l'API est volontairement limitée. Toute personne habilitée à lancer ou atteindre le client local peut voir les métriques retournées. Ne pas exposer ce processus à Internet ni le relier à un point d'accès distant non authentifié. Ce candidat utilise le SDK 1.x, pas le protocole 2026. Toute prise en charge ultérieure exige un contrôle de compatibilité et de sécurité explicite.

## Pourquoi ce projet ?

Il échange la richesse et l’historique du monitoring contre des sorties petites, bornées et déterministes. Si un outil de suivi existant répond déjà à vos besoins, privilégiez-le plutôt qu’un dispositif redondant. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) documente les dépendances exactes et leur provenance.

## Feuille de route

1. Vérifier la révision source finale, maintenir les dépendances et la sécurité, et qualifier de vrais clients MCP historiques en dehors des fixtures SDK.
2. Envisager un producteur séparé, ouvert et indépendamment testable de projection d'état ; garder une interface minimale.
3. Envisager des preuves authentifiées de sauvegarde uniquement après qualification native indépendante des restaurations et attestations. Aucun outil de ce type en V1.

Aucune administration distante ni commande arbitraire prévue.
