import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useParams } from '../../router';
import { FiArrowLeft, FiArrowRight, FiAward, FiBookOpen, FiCheck, FiCheckCircle, FiClock, FiCopy, FiHelpCircle, FiPlay } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { UserContext } from '../../context/UserContext';
import { findLesson, getCompletedLessonKeys, getNextLesson, markLessonCompleted } from '../../data/lessonCatalog';
import { Badge, Button, ButtonLink, EmptyState, LoadingState, Surface, Tabs } from '../foundations/Primitives';
import '../../styles/ui/LessonDetail.css';

SyntaxHighlighter.registerLanguage('bash', bash);
SyntaxHighlighter.registerLanguage('sh', bash);
SyntaxHighlighter.registerLanguage('shell', bash);
SyntaxHighlighter.registerLanguage('cisco', bash);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('python', python);

function normalizeLineEndings(text = '') {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function extractSections(markdown) {
  const normalized = normalizeLineEndings(markdown);
  const parts = normalized.split(/^##### /m);
  const sections = [];

  if (parts[0]?.trim()) {
    sections.push({ id: 'overview', label: 'Overview', content: parts[0].trim() });
  }

  for (let i = 1; i < parts.length; i += 1) {
    const lines = parts[i].split('\n');
    const title = lines[0].trim();
    const content = lines.slice(1).join('\n').trim();
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `section-${i}`;
    sections.push({ id, label: title, content });
  }

  return sections;
}

export function parseQuizQuestions(markdown) {
  const normalized = normalizeLineEndings(markdown);
  const section = normalized.split('##### Knowledge Check')[1]?.split('##### ')[0];
  if (!section) return [];

  const questions = [];
  const mcRegex = /(\d+)\.\s+(.*?)\n\s+a\)\s+(.*?)\n\s+b\)\s+(.*?)\n\s+c\)\s+(.*?)\n\s+d\)\s+(.*?)\n\s+Answer:\s+([a-d])\)?\s*(.*)/g;
  const matchedIds = new Set();

  for (const match of section.matchAll(mcRegex)) {
    matchedIds.add(match[1]);
    questions.push({
      id: match[1],
      type: 'multiple-choice',
      question: match[2].trim(),
      options: [
        { id: 'a', text: match[3].trim() },
        { id: 'b', text: match[4].trim() },
        { id: 'c', text: match[5].trim() },
        { id: 'd', text: match[6].trim() },
      ],
      correctAnswer: match[7].toLowerCase(),
      explanation: match[8]?.trim() || '',
    });
  }

  const openRegex = /(\d+)\.\s+(.*?)\n\s+Answer:\s+(.*?)(?:\n|$)/g;
  for (const match of section.matchAll(openRegex)) {
    if (!matchedIds.has(match[1])) {
      questions.push({
        id: match[1],
        type: 'open-ended',
        question: match[2].trim(),
        correctAnswer: match[3].trim(),
      });
    }
  }

  return questions.sort((a, b) => Number(a.id) - Number(b.id));
}

export default function LessonDetail() {
  const { moduleId, lessonId } = useParams();
  const { user, addXP } = useContext(UserContext);

  const catalogLesson = useMemo(() => findLesson(moduleId, lessonId), [moduleId, lessonId]);
  const nextLesson = useMemo(() => getNextLesson(moduleId, lessonId), [moduleId, lessonId]);

  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedCode, setCopiedCode] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [lessonCompleted, setLessonCompleted] = useState(false);

  const sections = useMemo(() => (markdown ? extractSections(markdown) : []), [markdown]);
  const quizQuestions = useMemo(() => (markdown ? parseQuizQuestions(markdown) : []), [markdown]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setAnswers({});
    setQuizSubmitted(false);
    setActiveTab('overview');

    const load = async () => {
      const targetUrl = catalogLesson ? catalogLesson.file : `/modules/module${moduleId}_lesson${lessonId}.md`;
      try {
        const res = await fetch(targetUrl);
        if (!res.ok) throw new Error('Lesson file not found');
        const contentType = res.headers.get('content-type') || '';
        const text = await res.text();
        if (contentType.includes('text/html') || text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
          throw new Error('Lesson content not available');
        }
        if (!cancelled) {
          const normalized = normalizeLineEndings(text);
          setMarkdown(normalized);
          const completed = getCompletedLessonKeys(user?.id);
          const key = catalogLesson?.key || `module${moduleId}_lesson${lessonId}`;
          setLessonCompleted(completed.includes(key));
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Could not load lesson content.');
          setMarkdown('');
          setLoading(false);
        }
      }
    };

    load();
    return () => { cancelled = true; };
  }, [moduleId, lessonId, catalogLesson, user?.id]);

  const markdownComponents = useMemo(() => ({
    code({ inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const language = match ? match[1] : '';
      const codeString = String(children).replace(/\n$/, '');

      if (inline || (!className && !codeString.includes('\n'))) {
        return <code className={className} {...props}>{children}</code>;
      }

      const handleCopy = () => {
        navigator.clipboard?.writeText(codeString).then(() => {
          setCopiedCode(codeString);
          setTimeout(() => setCopiedCode(null), 2000);
        }).catch(() => {});
      };

      return (
        <div className="code-block-wrapper">
          <div className="code-language-tag">{language || 'text'}</div>
          <button
            type="button"
            className={`code-copy-button ${copiedCode === codeString ? 'copied' : ''}`}
            onClick={handleCopy}
            aria-label="Copy code to clipboard"
          >
            {copiedCode === codeString ? <FiCheck /> : <FiCopy />}
          </button>
          <SyntaxHighlighter
            style={atomDark}
            language={language || 'bash'}
            PreTag="div"
            showLineNumbers={codeString.split('\n').length > 5}
            wrapLines
          >
            {codeString}
          </SyntaxHighlighter>
        </div>
      );
    },
  }), [copiedCode]);

  const completeLesson = () => {
    const key = catalogLesson?.key || `module${moduleId}_lesson${lessonId}`;
    const alreadyDone = lessonCompleted;
    markLessonCompleted(user?.id, key);
    setLessonCompleted(true);
    if (!alreadyDone && typeof addXP === 'function') {
      addXP(catalogLesson?.xpReward || 100);
    }
  };

  const mcQuestions = quizQuestions.filter((q) => q.type === 'multiple-choice');
  const mcCorrectCount = mcQuestions.filter((q) => answers[q.id] === q.correctAnswer).length;

  const handleQuizSubmit = (event) => {
    event.preventDefault();
    setQuizSubmitted(true);
    if (mcQuestions.length === 0 || mcCorrectCount >= Math.ceil(mcQuestions.length * 0.6)) {
      completeLesson();
    }
  };

  if (loading) {
    return (
      <div className="lesson-detail-container">
        <LoadingState label="Loading lesson" />
      </div>
    );
  }

  if (loadError || !markdown) {
    return (
      <div className="lesson-detail-container" style={{ maxWidth: '48rem', margin: '2rem auto', padding: '0 1rem' }}>
        <EmptyState
          icon={<FiBookOpen />}
          title="Lesson not available yet"
          description="This lesson has not been published yet. Return to Learning Paths to pick an available lesson."
          action={<ButtonLink to="/dashboard/learning-paths"><FiArrowLeft aria-hidden="true" /> Back to Learning Paths</ButtonLink>}
        />
      </div>
    );
  }

  const currentSection = sections.find((s) => s.id === activeTab) || sections[0];
  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === currentSection?.id));

  return (
    <div className="lesson-detail-container" style={{ maxWidth: '62rem', margin: '0 auto', padding: '1.25rem' }}>
      <header className="lesson-header" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <ButtonLink to="/dashboard/learning-paths" variant="ghost" size="sm">
            <FiArrowLeft aria-hidden="true" /> Learning Paths
          </ButtonLink>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <Badge tone="info"><FiClock aria-hidden="true" /> {catalogLesson?.duration || '25 min'}</Badge>
            <Badge tone="xp">+{catalogLesson?.xpReward || 100} XP</Badge>
            {lessonCompleted && <Badge tone="success"><FiCheckCircle aria-hidden="true" /> Completed</Badge>}
          </div>
        </div>
        <h1 style={{ margin: 0 }}>{catalogLesson?.title || `Module ${moduleId} Lesson ${lessonId}`}</h1>
      </header>

      {sections.length > 1 && (
        <div style={{ marginBottom: '1.25rem', overflowX: 'auto' }}>
          <Tabs
            tabs={sections.map((s) => ({ id: s.id, label: s.label }))}
            value={currentSection?.id}
            onChange={setActiveTab}
            label="Lesson sections"
          />
        </div>
      )}

      <Surface padding="lg" className="lesson-content-surface">
        {currentSection?.id === 'knowledge-check' ? (
          <section className="lesson-quiz" style={{ maxWidth: '70ch' }}>
            <h2><FiHelpCircle aria-hidden="true" /> Knowledge Check</h2>
            {quizQuestions.length === 0 ? (
              <p>No structured quiz questions were found for this lesson. You can mark the lesson complete below.</p>
            ) : (
              <form onSubmit={handleQuizSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {quizQuestions.map((q) => {
                  const selected = answers[q.id] || '';
                  const isCorrect = quizSubmitted && q.type === 'multiple-choice' && selected === q.correctAnswer;
                  const isWrong = quizSubmitted && q.type === 'multiple-choice' && selected !== q.correctAnswer;

                  return (
                    <fieldset
                      key={q.id}
                      style={{
                        border: '1px solid var(--color-border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1rem',
                        margin: 0,
                      }}
                    >
                      <legend style={{ fontWeight: 600, padding: '0 0.25rem' }}>{q.id}. {q.question}</legend>
                      {q.type === 'multiple-choice' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                          {q.options.map((opt) => (
                            <label key={opt.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', cursor: 'pointer' }}>
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                value={opt.id}
                                checked={selected === opt.id}
                                onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                              />
                              <span><strong>{opt.id.toUpperCase()}.</strong> {opt.text}</span>
                            </label>
                          ))}
                          {isCorrect && <p style={{ color: 'var(--color-success)', margin: '0.5rem 0 0' }}><FiCheck aria-hidden="true" /> Correct{q.explanation ? `: ${q.explanation}` : '.'}</p>}
                          {isWrong && <p style={{ color: 'var(--color-danger)', margin: '0.5rem 0 0' }}>Correct answer: {q.correctAnswer.toUpperCase()}{q.explanation ? ` (${q.explanation})` : ''}.</p>}
                        </div>
                      ) : (
                        <div style={{ marginTop: '0.5rem' }}>
                          <textarea
                            rows={3}
                            style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-sm)' }}
                            placeholder="Write your answer to compare with the model answer..."
                            value={selected}
                            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          />
                          {quizSubmitted && (
                            <p style={{ marginTop: '0.5rem', color: 'var(--color-text-secondary)' }}>
                              <strong>Model answer:</strong> {q.correctAnswer}
                            </p>
                          )}
                        </div>
                      )}
                    </fieldset>
                  );
                })}
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Button type="submit">Check answers</Button>
                  {quizSubmitted && mcQuestions.length > 0 && (
                    <span role="status" aria-live="polite" data-technical>
                      Score: {mcCorrectCount} / {mcQuestions.length}
                    </span>
                  )}
                </div>
              </form>
            )}
          </section>
        ) : (
          <article className="markdown-content" style={{ maxWidth: '70ch', overflowWrap: 'break-word' }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {currentSection?.content || markdown}
            </ReactMarkdown>
          </article>
        )}

        <footer
          className="lesson-footer-actions"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--color-border-subtle)',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {activeIndex > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setActiveTab(sections[activeIndex - 1].id)}>
                <FiArrowLeft aria-hidden="true" /> Previous section
              </Button>
            )}
            {activeIndex < sections.length - 1 && (
              <Button variant="secondary" size="sm" onClick={() => setActiveTab(sections[activeIndex + 1].id)}>
                Next section <FiArrowRight aria-hidden="true" />
              </Button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {!lessonCompleted && (
              <Button size="sm" onClick={completeLesson}>
                <FiAward aria-hidden="true" /> Mark lesson complete
              </Button>
            )}
            {catalogLesson?.relatedGame && (
              <ButtonLink to={`/dashboard/${catalogLesson.relatedGame.slug}`} variant="secondary" size="sm">
                <FiPlay aria-hidden="true" /> Practice: {catalogLesson.relatedGame.label}
              </ButtonLink>
            )}
            {nextLesson && (
              <ButtonLink to={nextLesson.path} size="sm">
                Next: {nextLesson.title} <FiArrowRight aria-hidden="true" />
              </ButtonLink>
            )}
          </div>
        </footer>
      </Surface>
    </div>
  );
}
