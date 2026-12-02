# Skolengo (ENT)

Emploi du temps et devoirs des ENT Skolengo/Kosmos (complète PRONOTE et EcoleDirecte). Service cloud, France uniquement.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Skolengo (ENT)** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

Connectez-vous une fois à l'ENT Skolengo de votre établissement, hors de Gladys, pour obtenir un jeton d'actualisation OpenID Connect (la même connexion que l'application mobile Skolengo). Ouvrez ensuite l'onglet **Configuration** et renseignez : l'URL de découverte (`.well-known/openid-configuration`) de votre ENT, l'identifiant client (et le secret si nécessaire), le jeton d'actualisation et l'identifiant de l'élève. Le fuseau horaire, le nombre de jours à venir (14 par défaut) et l'intervalle de rafraîchissement (15 minutes par défaut, 5 au minimum) sont facultatifs. Cliquez sur **Tester la connexion** : l'intégration lit vos données et affiche son état. Si Skolengo refuse le jeton, collez-en un nouveau. Le service renouvelle le jeton, l'intégration conserve elle-même le nouveau.

## Utilisation

Une fois configurée, ajoutez l'appareil **Skolengo** depuis l'écran de découverte. Il a cinq capteurs en lecture seule : devoirs à faire, cours du jour, cours annulés aujourd'hui (compteurs), prochain cours et prochain devoir (textes). Ils sont actualisés à l'intervalle choisi et utilisables dans les tableaux de bord et les scènes. Les points d'accès de l'emploi du temps et des devoirs sont ceux de l'application mobile Skolengo : ce n'est pas une API publique officielle et elle peut changer.

## Scènes et tableaux de bord

**Déclencheurs** : _Nouveau devoir_ (filtre par matière ; variables : matière, titre, date limite) et _Cours annulé_ (variables : matière, titre, début, salle). Ils se déclenchent une fois par nouvel élément, jamais à la première lecture après un démarrage. **Action** : _Actualiser Skolengo_ lit les données tout de suite et renvoie les devoirs à faire, les cours du jour et les cours annulés du jour. **Widget** : _Vue d'ensemble scolaire_ affiche les compteurs, le prochain cours et devoir, la liste des devoirs à faire et un bouton d'actualisation.

## Limites

Seuls les 10 premiers nouveaux éléments d'une lecture déclenchent un événement. La liste des devoirs déjà vus est gardée en mémoire : après un redémarrage, la première lecture repart en silence.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-skolengo-ent/issues).
