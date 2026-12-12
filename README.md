# KASVORA — Your World of Entertainment

## Project info


If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```


## 🛠️ Unified Security & Action Workflow

```mermaid
graph TD
    A[User Registers with Email & Password] -->|Strong Password Check| B(localStorage Flag set)
    B --> C(createUserWithEmailAndPassword)
    C --> D[Auto Login occurs in Firebase]
    D --> E{Is Email Verified?}
    E -->|No| F[Show Verification Pending Screen]
    E -->|Yes or Google Login| G[Grant Full Access to App]
    
    F -->|Background Polling every 3s| H(Auto Reload User Profile)
    H --> E
    
    F -->|Click Resend Email| I(Send New Verification Email & Start 60s Cooldown)
    
    J[User Clicks Email Link] -->|verifyEmail / resetPassword| K[App Route: /auth-action]
    K -->|applyActionCode / confirmPasswordReset| L[Custom Verification / Reset Success Screen]
```

---


## 🔐 Firebase Console Configuration Checklist

To configure Firebase so it routes your email links to this beautiful new action handler:

### 1. Update the Email Templates Action URL
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project: **`streamke-bcb5a`**.
3. Navigate to **Authentication** ➔ **Templates** tab.
4. Click on **Email address verification** (or **Password reset**), and click the edit icon.
5. Click **Customize Action URL** at the bottom:
   - Change the Action URL to your production domain or local test URL:
     `https://streamke-bcb5a.firebaseapp.com/auth-action`
     *(Note: Firebase also lets you use your own Vercel or custom domain if configured)*.
6. Click **Save** to apply!

---

## 🌟 Visual Preview of Security Upgrades

| Feature | Design Highlights |
| :--- | :--- |
| **Real-time Password Strength** | A list of requirements that toggle from grey to green with active bubble icons as you type. |
| **Forgot Password form** | Transparent glass pane, unified email search validation, loading spinners, and fade-in recovery notices. |
| **Custom landing card** | Verification status check animation, secure action handling, instant login redirects. |

> [!TIP]
> **Password reset security:** The password reset flow on the custom action page ensures that users cannot set a weak password when recovering their account, keeping the entire platform 100% secure from end-to-end.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS




## Flux vidéo autorisés (VF / VO / VOSTFR)

KASVORA utilise maintenant un catalogue local de manifests vidéo dans `public/streams.json`. Il ne récupère pas les films depuis des sites d'embed tiers. TMDB sert uniquement aux affiches et métadonnées : il ne fournit pas les droits ni les fichiers vidéo.

Ajoute uniquement des vidéos que tu as produites, que tu possèdes, qui sont dans le domaine public ou pour lesquelles tu as une autorisation écrite de diffusion. Héberge-les chez un prestataire vidéo (par exemple Cloudflare Stream, Mux ou un autre hébergeur compatible HLS) et utilise les URL de lecture générées par ce prestataire.

Exemple de `public/streams.json` :

```json
{
  "movies": {
    "12345": {
      "tracks": [
        { "language": "fr", "label": "Français (VF)", "url": "https://TON-HOSTING/manifest-vf.m3u8" },
        { "language": "en", "label": "Anglais (VO)", "url": "https://TON-HOSTING/manifest-vo.m3u8" }
      ],
      "subtitles": [
        { "language": "fr", "label": "Français (VOSTFR)", "url": "/subtitles/12345-fr.vtt" }
      ]
    }
  },
  "episodes": {
    "67890:1:1": {
      "tracks": [
        { "language": "fr", "label": "Français (VF)", "url": "https://TON-HOSTING/episode-vf.m3u8" },
        { "language": "en", "label": "Anglais (VO)", "url": "https://TON-HOSTING/episode-vo.m3u8" }
      ],
      "subtitles": []
    }
  }
}
```

Les identifiants `12345` et `67890` sont des exemples : remplace-les par les identifiants TMDB correspondants. Les liens `TON-HOSTING` sont des valeurs fictives à remplacer par tes propres liens de lecture autorisés. Les fichiers de sous-titres doivent être au format WebVTT (`.vtt`). Ne mets jamais de clé secrète d'API dans `public/` ou dans une variable `VITE_*`.

Sans entrée correspondante dans ce catalogue, le lecteur affiche « Vidéo non disponible » au lieu de renvoyer les visiteurs vers une source non vérifiée. Les pistes audio multiples présentes dans un manifeste HLS sont proposées dans le menu Langue audio.

## 🎧 Audio français (VF), VO et sous-titres

Le lecteur prend en charge deux méthodes pour les contenus que tu es autorisé à diffuser :

1. **Plusieurs versions vidéo** : une URL HLS `.m3u8` pour la VF et une autre pour la VO. Le lecteur affiche un sélecteur de langue et choisit le français par défaut lorsqu'il existe.
2. **Plusieurs pistes audio dans un même HLS** : le manifeste `.m3u8` expose plusieurs pistes audio. Le lecteur affiche alors le sélecteur « Langue audio » fourni par HLS.js.

Les sous-titres sont des fichiers WebVTT `.vtt` séparés. VOSTFR signifie audio original + sous-titres français ; ce n'est pas un doublage.

### Ajouter les sources d'un film

Dans `public/streams.json`, ajoute une entrée dont la clé est l'identifiant TMDB du film. Exemple de structure (remplace les URL d'exemple par tes propres flux autorisés) :

```json
{
  "movies": {
    "550": {
      "tracks": [
        { "language": "fr", "label": "Français (VF)", "url": "https://media.example.org/film-vf/master.m3u8" },
        { "language": "en", "label": "English (VO)", "url": "https://media.example.org/film-vo/master.m3u8" }
      ],
      "subtitles": [
        { "language": "fr", "label": "Français (VOSTFR)", "url": "https://media.example.org/film-fr.vtt" }
      ]
    }
  },
  "episodes": {}
}
```

### Ajouter un épisode de série

La clé d'un épisode est `ID_TMDB:saison:épisode`. Exemple : `1399:1:1` pour la saison 1, épisode 1 d'une série dont l'identifiant TMDB est 1399.

```json
{
  "movies": {},
  "episodes": {
    "1399:1:1": {
      "tracks": [
        { "language": "fr", "label": "Français (VF)", "url": "https://media.example.org/serie-s01e01-vf/master.m3u8" },
        { "language": "en", "label": "English (VO)", "url": "https://media.example.org/serie-s01e01-vo/master.m3u8" }
      ],
      "subtitles": []
    }
  }
}
```

**Important :** TMDB sert à afficher les titres, affiches et descriptions ; il ne fournit pas les vidéos ni les doublages. Le sélecteur VF n'apparaît que si une vraie source française est renseignée. N'ajoute que des vidéos dont tu possèdes les droits ou une autorisation de diffusion. Les liens doivent être accessibles en HTTPS et autoriser le chargement depuis le domaine du site (CORS pour HLS et les sous-titres).
