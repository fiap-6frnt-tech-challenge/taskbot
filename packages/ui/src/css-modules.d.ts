// Next e Vite já declaram os CSS Modules; isto vale só para o typecheck do pacote
declare module "*.module.css" {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}
