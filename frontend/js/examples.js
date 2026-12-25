// Messages offered on the home screen, in the same order in both languages:
// two scams, one suspicious, one everyday message.
// They go through the real API: backend/tests/test_examples.py checks their verdicts with the current data.
// Titles describe the message and never announce the verdict.
export const EXAMPLES = {
  en: [
    { icon: "gift", title: "Prize", text: "Congratulations! Your number won $750 in our Christmas draw. Claim your gift now: bit.ly/xmas-claim" },
    { icon: "lock", title: "Blocked account", text: "Your wallet will be suspended tonight. Reply with your PIN code to keep it active." },
    { icon: "phone", title: "Customer support", text: "Hello, this is customer support. Please call us back about your account." },
    { icon: "chat", title: "Invitation", text: "Hi, are you free on Saturday? We are having lunch at home around 1." },
  ],
  fr: [
    { icon: "gift", title: "Gain", text: "Félicitations ! Votre numéro a gagné 75 000 F à la tombola de Noël. Réclamez votre cadeau ici : bit.ly/noel-gain" },
    { icon: "lock", title: "Compte bloqué", text: "Votre compte sera suspendu ce soir. Pour le garder actif, confirmez votre code secret ici : bit.ly/compte-actif" },
    { icon: "phone", title: "Service client", text: "Bonjour, ici le service client. Merci de nous rappeler au sujet de votre compte." },
    { icon: "chat", title: "Invitation", text: "Salut, tu es libre samedi ? On déjeune à la maison vers 13 h." },
  ],
};
