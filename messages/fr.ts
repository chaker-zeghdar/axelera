/**
 * Dashboard UI strings, French (the source shape: en.ts and ar.ts must match it).
 * Functions take the values to insert, so every interpolation is type-checked.
 */
export const fr = {
  meta: {
    title: "Tableau de bord · AXELERA",
  },
  common: {
    illustrative: "Illustratif",
    illustrativeHint: "Données d'exemple, pas des résultats réels",
    retry: "Réessayer",
    close: "Fermer",
    cancel: "Annuler",
    save: "Enregistrer",
    loading: "Chargement…",
    seeAll: "Tout voir",
    allAlgeria: "Toute l'Algérie",
    notEnoughData: "Pas encore assez de données de livraison",
    sampleSize: (orders: number, sellers: number) =>
      `${orders} commande${orders > 1 ? "s" : ""} · ${sellers} vendeur${sellers > 1 ? "s" : ""}`,
    score: "Score",
    delivered: "Livré",
    comingNext: "Bientôt ici",
  },
  demo: {
    banner: "Mode démo : toutes les données sont illustratives.",
    reset: "Réinitialiser la démo",
    resetDone: "Données de démo réinitialisées.",
  },
  nav: {
    label: "Navigation principale",
    overview: "Vue d'ensemble",
    search: "Recherche photo",
    products: "Produits gagnants",
    results: "Résultats",
    watchlist: "Suivis",
    suppliers: "Fournisseurs",
    settings: "Paramètres",
    admin: "Admin",
    collapse: "Réduire le menu",
    expand: "Agrandir le menu",
    openMenu: "Ouvrir le menu",
    skip: "Aller au contenu",
  },
  topbar: {
    searchLabel: "Rechercher un produit",
    searchPlaceholder: "Rechercher un produit…",
    searchEmpty: "Aucun produit trouvé.",
    searchHint: "Tapez au moins 2 lettres",
    openSearch: "Ouvrir la recherche",
    wilaya: "Wilaya",
    wilayaHint: "Appliquée aux scores partout",
  },
  wilayaSelect: {
    placeholder: "Choisir une wilaya",
    filter: "Filtrer les wilayas",
    noMatch: "Aucune wilaya ne correspond.",
    newBadge: "Nouvelle",
  },
  alerts: {
    title: "Alertes",
    bell: (n: number) => (n > 0 ? `Alertes, ${n} non lue${n > 1 ? "s" : ""}` : "Alertes"),
    empty: "Aucune alerte pour l'instant.",
    markAll: "Tout marquer comme lu",
    markRead: "Marquer comme lu",
    unread: "Non lue",
    newAlert: "Nouvelle alerte",
    kinds: {
      saturation: "Saturation",
      score_up: "Score en hausse",
      score_down: "Score en baisse",
      trending: "Tendance",
      system: "AXELERA",
    },
  },
  spend: {
    title: "Dépenses du mois",
    of: (spent: string, budget: string) => `${spent} sur ${budget}`,
    limitReached: "Limite mensuelle atteinte",
    limitBody:
      "Les recherches et générations reprendront le mois prochain, ou quand un admin augmente votre budget.",
  },
  profile: {
    plan: { beta: "Bêta", free: "Gratuit", pro: "Pro", business: "Business" },
    admin: "Admin",
    signOut: "Se déconnecter",
  },
  language: {
    label: "Langue",
    names: { fr: "FR", ar: "عربي", en: "EN" },
    full: { fr: "Français", ar: "العربية", en: "English" },
  },
  states: {
    errorTitle: "Impossible de charger cette partie",
    errorBody: "Vérifiez votre connexion, puis réessayez.",
  },
  pages: {
    overview: {
      greeting: { morning: "Bonjour", evening: "Bonsoir" },
      greetingName: (greeting: string, name: string) => `${greeting}, ${name}`,
      dataCheck: "Meilleurs produits pour votre wilaya",
      dataCheckBody: "Lu depuis la couche de données (démo). L'écran complet arrive à l'étape 5.",
    },
    placeholders: {
      search: "Déposez une photo pour trouver les vidéos TikTok et pubs Meta qui la montrent.",
      products: "Tous les produits classés par Winning score, pour votre wilaya.",
      results: "Notez vos colis livrés et retournés : le score devient plus juste.",
      watchlist: "Vos produits suivis et leurs alertes.",
      suppliers: "Grossistes locaux vérifiés, et ceux que vous ajoutez.",
      settings: "Profil, langue, wilaya et dépenses du mois.",
      admin: "Indexation, vérification des fournisseurs et coûts.",
    },
  },
};

export type Messages = typeof fr;
