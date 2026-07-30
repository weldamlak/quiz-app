// src/App.jsx
import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [user, setUser] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [userAnswers, setUserAnswers] = useState([]);
  const [isFinished, setIsFinished] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // 1. Check if user is logged in on load
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser(session.user);
        fetchQuestions();
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        if (session) fetchQuestions();
      }
    );

    return () => authListener.subscription.unsubscribe();
  }, []);

  // 2. Google Login & Logout
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) alert(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  // 3. Fetch Questions from Supabase
  const fetchQuestions = async () => {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('id', { ascending: true });

    if (!error && data) setQuestions(data);
  };

  // 4. Handle Option Selection & Move to Next Step
  const selectOption = async (selectedIndex) => {
    const currentQ = questions[currentStep];
    const isCorrect = selectedIndex === currentQ.correct_index;

    const updatedAnswers = [
      ...userAnswers,
      {
        question_id: currentQ.id,
        question_text: currentQ.question_text,
        selected_index: selectedIndex,
        is_correct: isCorrect,
      },
    ];

    setUserAnswers(updatedAnswers);

    if (currentStep + 1 < questions.length) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsFinished(true);
      await saveResults(updatedAnswers);
    }
  };

  // 5. Save Results & Steps to Database
  const saveResults = async (finalAnswers) => {
    setStatusMsg('Saving results to database...');
    const correctCount = finalAnswers.filter((a) => a.is_correct).length;

    const { error } = await supabase.from('quiz_results').insert({
      user_id: user.id,
      user_email: user.email,
      score: correctCount,
      total_questions: questions.length,
      answers_recorded: finalAnswers,
    });

    if (error) {
      setStatusMsg('Error saving: ' + error.message);
    } else {
      setStatusMsg('Results successfully recorded in Supabase!');
    }
  };

  // 6. Restart Quiz
  const restartQuiz = () => {
    setCurrentStep(0);
    setUserAnswers([]);
    setIsFinished(false);
    setStatusMsg('');
  };

  // --- RENDERING SCREENS ---

  // Screen A: Not Logged In
  if (!user) {
    return (
      <div style={{ maxWidth: '500px', margin: '50px auto', textAlign: 'center' }}>
        <h2>Welcome to the Quiz App</h2>
        <button onClick={handleGoogleLogin} style={buttonStyle}>
          Sign in with Google
        </button>
      </div>
    );
  }

  // Screen B: Quiz Finished
  if (isFinished) {
    const score = userAnswers.filter((a) => a.is_correct).length;
    return (
      <div style={{ maxWidth: '500px', margin: '50px auto', textAlign: 'center' }}>
        <h2>Quiz Completed!</h2>
        <h3>
          Score: {score} / {questions.length}
        </h3>
        <p>{statusMsg}</p>
        <button onClick={restartQuiz} style={buttonStyle}>
          Try Again
        </button>
      </div>
    );
  }

  // Screen C: Quiz Step-by-Step
  const currentQ = questions[currentStep];
  return (
    <div style={{ maxWidth: '500px', margin: '50px auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <small>User: {user.email}</small>
        <button onClick={handleLogout}>Logout</button>
      </div>
      <hr />

      {currentQ ? (
        <div>
          <p>
            <strong>
              Question {currentStep + 1} of {questions.length}
            </strong>
          </p>
          <h3>{currentQ.question_text}</h3>
          <div style={{ marginTop: '20px' }}>
            {currentQ.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => selectOption(idx)}
                style={buttonStyle}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p>Loading questions...</p>
      )}
    </div>
  );
}

const buttonStyle = {
  display: 'block',
  width: '100%',
  padding: '12px',
  margin: '8px 0',
  cursor: 'pointer',
};