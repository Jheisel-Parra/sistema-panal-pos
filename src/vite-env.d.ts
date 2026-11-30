/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DOLAR_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
