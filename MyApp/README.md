# Project 

## Instalar dependencias

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

## 🧱 PASOS PARA PROYECTO (para Tailwind v4 + Vite)

### 1️⃣ Crea el proyecto React con Vite

```bash
npm create vite@latest MyApp
cd MyApp
npm install
```

Selecciona:

- Framework: `React`
- Variant: `JavaScript`

---

### 2️⃣ Instala Tailwind (nuevo método)

```bash
npm install tailwindcss @tailwindcss/vite

```

---

### 3️⃣ Configura Vite para usar Tailwind

Abre el archivo **`vite.config.js`** y cámbialo por esto:

```jsx
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
})

```

---

### 4️⃣ Configura tu CSS

Abre el archivo **`src/index.css`**

y reemplázalo con:

```css
@import "tailwindcss";

```

💡 *Ya no necesitas escribir `@tailwind base; @tailwind components; @tailwind utilities;` — en v4, se reemplaza por una sola línea `@import "tailwindcss";`.*

---

### 5️⃣ Instala los iconos (lucide-react)

```bash
npm install lucide-react

```

### 6️⃣ Pega tu código

Abre `src/App.jsx` y reemplaza todo el contenido por tu código completo.

Y en `src/main.jsx`, asegúrate de tener:

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

```

---

### 7️⃣ Ejecuta la app

En la terminal:

```bash
npm run dev

```

Verás algo así:

```
  VITE v6.0.0  ready in 350ms

  ➜  Local:   http://localhost:5173/

```

Abre esa URL en tu navegador ✅

Tu app “Gestor de Tickets” debería funcionar perfectamente con Tailwind v4.
