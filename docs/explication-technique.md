# Explication technique — modélisation MongoDB de Voyago

Ce document décrit les choix de modélisation et les requêtes réellement exécutées par l'application. Il correspond à l'implémentation présente dans le dépôt, et non à une architecture théorique.

## Pourquoi un modèle orienté documents

Une recherche d'hébergement lit toujours le nom, la ville, le prix, la capacité, la note et quelques équipements. Ces informations sont stockées dans un seul document `accommodations`. Une lecture suffit pour afficher une carte ou une fiche, sans jointure.

MongoDB est utilisé comme base réelle. Le catalogue, les disponibilités, les réservations et les statistiques du tableau de bord proviennent de requêtes exécutées par l'API.

## Documents embarqués

Le document d'hébergement embarque :

- `location` : ville, pays, adresse et coordonnées ;
- `rating` : moyenne et nombre de notes ;
- `host` : nom et statut vérifié ;
- `rules` : tabac, animaux, heures d'arrivée et de départ.

Ces sous-documents sont petits, toujours lus avec l'hébergement, et ne sont pas partagés entre plusieurs fiches. Les embarquer évite une jointure à chaque recherche.

La note affichée est une valeur dénormalisée. Le tri et le filtre par note utilisent `rating.average` sans parcourir la collection `reviews`. Lorsqu'un avis est publié par l'API, la moyenne et le compteur sont mis à jour dans la même transaction que l'insertion de l'avis. Les avis du jeu de données initial sont intégrés à cette moyenne avec la même formule. La moyenne peut aussi représenter des notes importées qui ne sont pas stockées comme avis individuels. C'est pourquoi la moyenne des avis écrits, obtenue par `$lookup`, peut différer de `rating.average`.

## Tableaux

`amenities` et `images` sont des tableaux. Un filtre d'équipement utilise `$all` : l'hébergement doit posséder chaque équipement demandé. L'index multiclés `idx_accommodation_amenities` sert ces recherches.

## Références

Les réservations et les avis ne sont pas embarqués dans l'hébergement.

Un avis référence l'hébergement par un ObjectId. Le nombre d'avis n'est pas borné. Les embarquer ferait grossir le document d'hébergement sans limite. La fiche détail joint les avis avec `$lookup`.

Une réservation conserve `accommodation.id`, un ObjectId, et copie aussi le nom, la ville, le pays et l'image principale. Cette copie est un instantané historique. Si l'administrateur modifie plus tard le nom ou le prix de l'annonce, la réservation continue d'afficher ce qui a été réservé. La liste des réservations n'a pas besoin d'une jointure pour s'afficher. L'ObjectId reste disponible pour les contrôles de disponibilité et les agrégations.

Le voyageur est embarqué sous forme de nom et d'e-mail, car une réservation peut être créée sans compte. L'e-mail sert à retrouver les réservations après connexion.

Les utilisateurs sont une collection séparée. Le mot de passe est stocké uniquement sous forme de hash bcrypt.

## Validation

Les schémas Mongoose refusent un prix négatif, une capacité hors de l'intervalle 1–30, une note hors bornes et les champs embarqués obligatoires manquants. Les validateurs Express refusent un ObjectId, une date, un e-mail ou un paramètre de recherche invalide. Le service de réservation recalcule le nombre de nuits et le montant total. Le navigateur ne décide pas du prix enregistré.

## Index

Les index sont créés par `backend/scripts/createIndexes.js`.

- ville, prix, type et note : filtres de recherche ;
- index composé `idx_accommodation_search` : séjour actif, ville, type, capacité, prix, note ;
- index de disponibilité sur la réservation : identifiant de l'hébergement, statut et dates ;
- index unique sur la référence de réservation ;
- index unique sur l'e-mail utilisateur.

Un index composé se lit de gauche à droite. L'égalité sur `isActive`, la ville et le type peut utiliser l'index de recherche. La première inégalité, par exemple `capacity >= 2`, est la dernière clé que l'index applique efficacement. Les clés suivantes peuvent encore être filtrées après la lecture de l'index.

La démonstration `explain("executionStats")` sur une recherche de riads à Marrakech a utilisé `idx_accommodation_search`, avec 3 clés examinées et 2 documents examinés pour 2 résultats. Un parcours de collection aurait lu les 120 hébergements.

Les index accélèrent les lectures et ralentissent légèrement les écritures. Seuls les index correspondant à des requêtes de l'application ont été créés.

## Disponibilité et chevauchement

L'arrivée est inclusive et le départ est exclusif. Deux réservations confirmées se chevauchent lorsque :

```text
existing.checkIn < requested.checkOut
ET
existing.checkOut > requested.checkIn
```

Un départ le 23 décembre et une arrivée le 23 décembre sont compatibles. Une réservation annulée ne bloque plus les dates.

## Transaction et concurrence

La création d'une réservation s'exécute dans une transaction MongoDB :

1. ouverture d'une session ;
2. incrément de `bookingVersion` sur l'hébergement actif ;
3. validation des dates, de la capacité, du nombre de nuits et du total ;
4. recherche d'un chevauchement confirmé ;
5. insertion de la réservation ;
6. validation de la transaction, ou annulation puis nouvel essai en cas de conflit d'écriture.

L'isolation snapshot ne suffit pas à elle seule. Deux transactions peuvent lire « aucun chevauchement » puis insérer deux réservations différentes, car ces insertions n'écrivent pas le même document. L'incrément de `bookingVersion` force les deux transactions à écrire le même hébergement. L'une d'elles est annulée, réessaie, et constate alors la réservation déjà confirmée.

Limites de cette stratégie :

- MongoDB doit fonctionner en replica set. Un `mongod` autonome ne permet pas les transactions.
- Si les tentatives sont épuisées, l'API répond 503 et le client peut réessayer.
- La validation du navigateur n'est qu'une aide. Le contrôle définitif est fait par l'API.
- Le compteur `bookingVersion` est un détail de concurrence. Il n'est pas renvoyé au client.

Le test automatisé envoie deux réservations qui se chevauchent en même temps. Une seule est acceptée.

## Requêtes avancées

1. Recherche multicritère avec `$gte`, `$lte` et `$all`.
2. Filtre sur les champs embarqués `location.city`, `location.country` et sur le tableau `amenities`.
3. Recherche de disponibilité par agrégation et `$lookup` vers les réservations confirmées.
4. Note moyenne par destination avec `$match`, `$group`, `$avg` et `$sort`.
5. Statistiques de réservation : nombre, chiffre d'affaires confirmé, réservations par destination, hébergements les plus réservés.
6. `$lookup` entre hébergements et avis.
7. Inspection du plan d'exécution avec `explain("executionStats")`.
8. Mise à jour de tableau avec `$addToSet`.
9. Annulation : passage du statut à `CANCELLED`, ce qui rend les dates à nouveau réservables.
10. Transaction de réservation.

Ces opérations sont exécutées par l'API ou par `backend/scripts/demoQueries.js`. Les pipelines peuvent aussi être lancés dans MongoDB Compass ou avec `backend/scripts/queries.mongosh.js`.

## Authentification de démonstration

La connexion compare le mot de passe au hash, puis renvoie un jeton JWT. Les routes d'administration exigent ce jeton et le rôle `admin`. Ce mécanisme sert la démonstration du module. Il ne constitue pas une gestion d'identité de production.
