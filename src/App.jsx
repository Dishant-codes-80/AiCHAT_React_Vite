import { useEffect, useId, useRef, useState } from 'react'
import './App.css'
import { URL } from './constants';
import RecentSearch from './components/RecentSearch';
import QuestionAnswer from './components/QuestionAnswer';

function App() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState([]);
  const [recentHistory, setRecentHistory] = useState(JSON.parse(localStorage.getItem('history')) || []);
  const [selectedHistory, setSelectedHistory] = useState('')
  const scrollToAns = useRef();
  const [loader, setLoader] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  const askQuestion = async () => {
    if (!question && !selectedHistory) {
      return false
    }

    if (question) {
      if (localStorage.getItem('history')) {
        let history = JSON.parse(localStorage.getItem('history'))
        history = history.slice(0,19);
        history = [question, ...history]
        history = history.map((item) => item.charAt(0).toUpperCase() + item.slice(1).trim());
        history = [...new Set(history)];
        localStorage.setItem('history', JSON.stringify(history))
        setRecentHistory(history)
      } else {
        localStorage.setItem('history', JSON.stringify([question]))
        setRecentHistory([question])
      }
    }

    const payloadData = question ? question : selectedHistory
    const payload = {
      "contents": [{
        "parts": [{ "text": payloadData }]
      }]
    }

    setLoader(true);
    try {
      let response = await fetch(URL, {
        method: "POST",
        body: JSON.stringify(payload)
      })
      response = await response.json();
      let dataString = response.candidates[0].content.parts[0].text;
      dataString = dataString.split("* ");
      dataString = dataString.map((item) => item.trim())

      setResult([...result, { type: 'q', text: question ? question : selectedHistory }, { type: 'a', text: dataString }])
      setQuestion('')
      setSelectedHistory('')

      setTimeout(() => {
        if (scrollToAns.current) {
          scrollToAns.current.scrollTop = scrollToAns.current.scrollHeight;
        }
      }, 100);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoader(false);
    }
  }

  const isEnter = (event) => {
    if (event.key === 'Enter') {
      askQuestion();
    }
  }

  useEffect(() => {
    if (selectedHistory) {
      askQuestion();
    }
  }, [selectedHistory])

  // Dark mode feature
  const [darkMode, setDarkMode] = useState('dark');
  useEffect(() => {
    if (darkMode === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  // Toggle sidebar on mobile
  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  }

  return (
    <div className={darkMode === 'dark' ? 'dark' : 'light'}>
      <div className='flex flex-col h-screen'>
        {/* Mobile Header */}
        <div className='md:hidden flex justify-between items-center p-4 border-b dark:border-gray-700'>
          <button 
            onClick={toggleSidebar}
            className='p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700'
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className='text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-700 to-violet-700'>
            AI Assistant
          </h1>
          <div className='w-8'></div> {/* For alignment */}
        </div>

        <div className='flex flex-1 overflow-hidden'>
          {/* Sidebar - Hidden on mobile, shown on medium screens and up */}
          <div className={`fixed inset-y-0 left-0 transform ${showSidebar ? 'translate-x-0' : '-translate-x-full'} 
                          md:relative md:translate-x-0 z-20 w-64 bg-white dark:bg-gray-900 border-r 
                          dark:border-gray-700 transition-transform duration-300 ease-in-out`}>
            <div className='h-full overflow-y-auto'>
              <RecentSearch 
                recentHistory={recentHistory} 
                setRecentHistory={setRecentHistory} 
                setSelectedHistory={setSelectedHistory} 
              />
            </div>
          </div>

          {/* Overlay for mobile sidebar */}
          {showSidebar && (
            <div 
              className='fixed inset-0 bg-black bg-opacity-50 z-10 md:hidden'
              onClick={() => setShowSidebar(false)}
            ></div>
          )}

          {/* Main Content */}
          <div className='flex-1 flex flex-col overflow-hidden'>
            <div className='p-4 md:p-8 flex-1 overflow-hidden flex flex-col'>
              <h1 className='text-2xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-700 to-violet-700 mb-6 text-center'>
                Hello User, Ask me Anything
              </h1>
              
              {loader && (
                <div className='flex justify-center my-4'>
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
                </div>
              )}

              <div 
                ref={scrollToAns} 
                className='flex-1 overflow-y-auto mb-4 pr-2 custom-scrollbar'
              >
                <div className='space-y-6'>
                  {result.map((item, index) => (
                    <QuestionAnswer key={index} item={item} index={index} />
                  ))}
                </div>
              </div>

              {/* Input Section */}
              <div className='mt-auto'>
                <div className='dark:bg-zinc-800 bg-red-100 w-full max-w-3xl mx-auto p-1 pr-2 rounded-3xl border border-zinc-700 flex items-center'>
                  <input 
                    type="text" 
                    value={question}
                    onKeyDown={isEnter}
                    onChange={(e) => setQuestion(e.target.value)}
                    className='flex-1 h-12 px-4 bg-transparent outline-none text-gray-900 dark:text-white placeholder-gray-500'
                    placeholder='Ask me anything...'
                  />
                  <button 
                    onClick={askQuestion}
                    disabled={!question.trim() && !selectedHistory}
                    className={`h-10 px-4 rounded-2xl bg-gradient-to-r from-pink-600 to-violet-600 text-white font-medium 
                              ${(!question.trim() && !selectedHistory) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'}`}
                  >
                    Ask
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Theme Toggle */}
        <div className='fixed bottom-4 right-4 z-10'>
          <select 
            value={darkMode}
            onChange={(e) => setDarkMode(e.target.value)} 
            className='p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:outline-none'
          >
            <option value="dark">Dark Mode</option>
            <option value="light">Light Mode</option>
          </select>
        </div>
      </div>
    </div>
  )
}

export default App;