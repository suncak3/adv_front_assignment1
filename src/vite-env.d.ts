/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "mock" (default) - in-browser mock backend; "rest" - real REST API at VITE_API_URL */
  readonly VITE_API_MODE?: 'mock' | 'rest';
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
