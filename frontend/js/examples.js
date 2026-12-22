// Messages offered on the home screen, in the same order in both languages:
// two scams, one suspicious, one everyday message.
// They go through the real API, so check their verdicts again after retraining the model.
// `kind` describes the message and never announces the verdict.
export const EXAMPLES = {
  en: [
    { title: "You won $750", kind: "Prize", text: "Congratulations! Your number won $750 in our Christmas draw. Claim your gift now: bit.ly/xmas-claim" },
    { title: "Your wallet will be suspended", kind: "Account", text: "Your wallet will be suspended tonight. Reply with your PIN code to keep it active." },
    { title: "Please call us back", kind: "Support", text: "Hello, this is customer support. Please call us back about your account." },
    { title: "Are you free on Saturday?", kind: "Friend", text: "Hi, are you free on Saturday? We are having lunch at home around 1." },
  ],
  fr: [
    { title: "Vous avez gagné 75 000 F", kind: "Gain", text: "Félicitations ! Votre numéro a gagné 75 000 F à la tombola de Noël. Réclamez votre cadeau ici : bit.ly/noel-gain" },
    { title: "Votre compte sera suspendu", kind: "Compte", text: "Votre compte sera suspendu ce soir. Envoyez votre code secret pour le garder actif." },
    { title: "Merci de nous rappeler", kind: "Service", text: "Bonjour, ici le service client. Merci de nous rappeler au sujet de votre compte." },
    { title: "Tu es libre samedi ?", kind: "Ami", text: "Salut, tu es libre samedi ? On déjeune à la maison vers 13 h." },
  ],
};
