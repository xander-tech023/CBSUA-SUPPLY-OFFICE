import { useEffect } from 'react'
import loginDocument from './html/index.html?raw'
import logo from './Image/logo.png'
import './CSS/style.css'

type LoginModule = { initializeLogin?: () => void };
const legacyModules = import.meta.glob<LoginModule>(
  './Javascript/{accounts,records,script,login}.ts',
  { eager: true }
);

const loginMarkup = new DOMParser()
  .parseFromString(loginDocument, 'text/html')
  .body.innerHTML.replaceAll('../Image/logo.png', logo)

function App() {
  useEffect(() => {
    const login = legacyModules['./Javascript/login.ts'];
    if (!login?.initializeLogin) {
      throw new Error('The login module could not be loaded.');
    }
    login.initializeLogin()
  }, [])

  return (
    <div
      className="font-sans min-h-screen"
      dangerouslySetInnerHTML={{ __html: loginMarkup }}
    />
  )
}

export default App
