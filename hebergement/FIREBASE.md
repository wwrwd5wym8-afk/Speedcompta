# Speedix sur Firebase (Google) — mise en place

Firebase remplace Supabase pour la version autonome. L'offre gratuite **Spark** ne met jamais le projet en pause pour inactivité et ne demande pas de carte bancaire.

## 1. Créer le projet (10 minutes, une seule fois)

1. Ouvrez https://console.firebase.google.com avec votre compte Google, puis **Créer un projet** : nom `speedix`, Google Analytics **désactivé**.
2. **Authentication** › **Commencer** › onglet **Sign-in method** › **E-mail/Mot de passe** › activer › Enregistrer.
3. **Firestore Database** › **Créer une base de données** › emplacement **europe-west9 (Paris)** › mode **production** › Créer.
4. **Firestore Database** › onglet **Règles** › remplacez tout le texte par le contenu du fichier `hebergement/firestore.rules` › **Publier**.
5. ⚙ **Paramètres du projet** › **Vos applications** › icône **</>** (Web) › nom `Speedix` › Enregistrer l'application.
   Firebase affiche un bloc `firebaseConfig` : envoyez **seulement** les valeurs `apiKey` et `projectId`. Elles sont publiques (comme l'adresse d'un site) : la sécurité vient des règles.

Ne transmettez jamais le mot de passe de votre compte Google ni une « clé de compte de service ».

## 2. Première connexion

1. Ouvrez Speedix (version autonome), cliquez sur **Créer mon mot de passe** et créez votre compte avec **julienchrist@myyahoo.com** (l'adresse éditeur inscrite dans les règles).
2. Un e-mail de vérification arrive : cliquez sur le lien, puis reconnectez-vous. Vos droits d'éditeur sont activés.

## 3. Reprendre vos données Supabase

1. Réactivez une dernière fois l'ancien projet : supabase.com › votre projet › **Resume project** (2 à 3 minutes).
2. Dans Speedix : **Paramètres** › carte **Hébergement des données : Firebase** › **Importer mes données depuis l'ancien serveur**, avec l'e-mail et le mot de passe de votre ancien compte.
3. Vos clients se reconnectent avec leur e-mail et leur **code d'accès (SC-…)** : leurs sociétés sont reprises automatiquement à leur première connexion.

## Ce qui change

| Fonction | Firebase gratuit (Spark) |
|---|---|
| Comptes, invitations, données, réseau de factures | ✓ |
| Mise en pause pour inactivité | jamais |
| Double authentification par application (TOTP) | ✓ après l'activation ci-dessous (facultatif) |
| Codes par SMS | forfait Blaze (payant à l'usage) |
| Réception des factures par e-mail, synchronisation bancaire | fonctions serveur : forfait Blaze |

## Facultatif : double authentification par application

Dans la console Google Cloud du projet (https://console.cloud.google.com, bouton **Activer Cloud Shell** en haut à droite), collez :

```
curl -s -X PATCH "https://identitytoolkit.googleapis.com/admin/v2/projects/$(gcloud config get-value project)/config?updateMask=mfa" \
 -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "X-Goog-User-Project: $(gcloud config get-value project)" -H "Content-Type: application/json" \
 -d '{"mfa":{"state":"ENABLED","providerConfigs":[{"state":"ENABLED","totpProviderConfig":{"adjacentIntervals":5}}]}}'
```

(Firebase demande au préalable : Authentication › Paramètres › **Passer à Identity Platform**, gratuit jusqu'à 50 000 utilisateurs actifs par mois.)
