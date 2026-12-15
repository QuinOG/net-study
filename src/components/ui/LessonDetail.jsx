import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams } from '../../router';
import { FiArrowLeft, FiArrowRight, FiAward, FiCheck, FiCheckCircle, FiChevronDown, FiClock, FiCopy, FiList, FiPlay, FiXCircle } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { findLesson, getNextLesson } from '../../data/lessonCatalog';
import { loadNetworkLesson } from '../../data/networkCourse';
import useLessonCompletion from '../../hooks/useLessonCompletion';
import { saveActiveTrack } from '../../utils/activeTrack';
import { EmptyState, LoadingState } from '../foundations/Primitives';
import LessonLab from './learning/LessonLab';
import NetworkLessonReader from './learning/NetworkLessonReader';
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

function extractSections(markdown, lesson) {
  const normalized = normalizeLineEndings(markdown);
  const parts = normalized.split(/^##### /m);
  const sections = [];

  if (parts[0]?.trim()) {
    // The catalog supplies the reader header. Older handouts use different
    // module numbers and durations, so omit only their opening metadata.
    let overview = parts[0].trim();
    if (lesson && /^### (?:Module|Lesson) \d/.test(overview)) {
      overview = overview
        .replace(/^### Module \d+: +(.+)\n+/, '**$1**\n\n')
        .replace(/^#{3,4} Lesson \d+\.\d+: .+$/m, '')
        .replace(/^\*\*Duration:\*\* [^\n]+$/m, '')
        .trim();
    }
    sections.push({ id: 'overview', label: 'Overview', content: overview });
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

const sectionNumber = (index) => String(index + 1).padStart(2, '0');
const PASS_RATIO = 0.6;

function textFromChildren(children) {
  return React.Children.toArray(children).map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : textFromChildren(child?.props?.children))).join('');
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).then(() => setCopied(true)).catch(() => {});
  };

  return (
    <figure className="nq-reader__code">
      <figcaption className="nq-reader__code-bar">
        <span data-technical>{language || 'text'}</span>
        <button
          type="button"
          className="nq-reader__copy"
          data-copied={copied || undefined}
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : 'Copy code to clipboard'}
        >
          {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
          <span aria-hidden="true">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </figcaption>
      <SyntaxHighlighter
        style={atomDark}
        language={language || 'bash'}
        PreTag="div"
        className="nq-reader__code-body"
        showLineNumbers={code.split('\n').length > 5}
        wrapLines
      >
        {code}
      </SyntaxHighlighter>
    </figure>
  );
}

const markdownComponents = {
  pre({ children }) {
    const child = React.Children.toArray(children)[0];
    const className = child?.props?.className || '';
    const language = /language-([\w+-]+)/.exec(className)?.[1] || '';
    const code = textFromChildren(child?.props?.children ?? children).replace(/\n$/, '');
    return <CodeBlock language={language} code={code} />;
  },
  code({ node, className, children, ...props }) {
    return <code className={className} {...props}>{children}</code>;
  },
  table({ node, ...props }) {
    return (
      <div className="nq-reader__table" role="region" aria-label="Scrollable table" tabIndex={0}>
        <table {...props} />
      </div>
    );
  },
};

export default function LessonDetail() {
  const { moduleId, lessonId } = useParams();
  const catalogLesson = useMemo(() => findLesson(moduleId, lessonId), [moduleId, lessonId]);
  const nextLesson = useMemo(() => getNextLesson(moduleId, lessonId), [moduleId, lessonId]);

  // Opening a lesson makes its course the one the dashboard and Paths show next.
  useEffect(() => saveActiveTrack(catalogLesson?.trackId), [catalogLesson]);

  if (catalogLesson?.networkObjective) {
    return <NetworkLessonReader key={catalogLesson.key} lesson={catalogLesson} nextLesson={nextLesson} loadLesson={loadNetworkLesson} />;
  }
  return <MarkdownLesson moduleId={moduleId} lessonId={lessonId} catalogLesson={catalogLesson} nextLesson={nextLesson} />;
}

function MarkdownLesson({ moduleId, lessonId, catalogLesson, nextLesson }) {
  const xpReward = catalogLesson?.xpReward || 100;
  const [lessonCompleted, completeLesson] = useLessonCompletion(catalogLesson?.key || `module${moduleId}_lesson${lessonId}`, xpReward);
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const contentsId = `${baseId}-contents`;

  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [contentsOpen, setContentsOpen] = useState(false);
  const [answers, setAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const readerRef = useRef(null);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);
  const tabRefs = useRef([]);
  const pendingFocus = useRef(false);

  const sections = useMemo(() => (markdown ? extractSections(markdown, catalogLesson) : []), [markdown, catalogLesson]);
  const quizQuestions = useMemo(() => (markdown ? parseQuizQuestions(markdown) : []), [markdown]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setAnswers({});
    setQuizSubmitted(false);
    setActiveTab('overview');
    setContentsOpen(false);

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
  }, [moduleId, lessonId, catalogLesson]);

  // After footer navigation, bring the new section into view and move focus to it.
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const reader = readerRef.current;
    if (reader && reader.getBoundingClientRect().top < 0) reader.scrollIntoView?.({ block: 'start' });
    panelRef.current?.focus({ preventScroll: true });
  }, [activeTab]);

  const mcQuestions = quizQuestions.filter((q) => q.type === 'multiple-choice');
  const mcCorrectCount = mcQuestions.filter((q) => answers[q.id] === q.correctAnswer).length;
  const requiredCorrect = Math.ceil(mcQuestions.length * PASS_RATIO);
  const quizPassed = mcQuestions.length === 0 || mcCorrectCount >= requiredCorrect;

  const handleQuizSubmit = (event) => {
    event.preventDefault();
    setQuizSubmitted(true);
    if (quizPassed) {
      completeLesson();
    }
  };

  if (loading) {
    return (
      <div className="nq-reader nq-reader--state">
        <LoadingState label="Loading lesson" />
      </div>
    );
  }

  if (loadError || !markdown) {
    return (
      <div className="nq-reader nq-reader--state">
        <EmptyState
          title="Lesson not available yet"
          action={<Link to="/dashboard/learning-paths" className="nq-reader__button nq-reader__button--primary"><FiArrowLeft aria-hidden="true" /> Back to learning paths</Link>}
        >
          This lesson has not been published yet. Return to learning paths to pick an available lesson.
        </EmptyState>
      </div>
    );
  }

  const currentSection = sections.find((s) => s.id === activeTab) || sections[0];
  const activeIndex = Math.max(0, sections.findIndex((s) => s.id === currentSection?.id));
  const prevSection = activeIndex > 0 ? sections[activeIndex - 1] : null;
  const nextSection = activeIndex < sections.length - 1 ? sections[activeIndex + 1] : null;
  const labSectionId = sections[0]?.id;
  const title = catalogLesson?.title || `Module ${moduleId} Lesson ${lessonId}`;
  const hasIndex = sections.length > 1;

  const selectSection = (id) => {
    setActiveTab(id);
    setContentsOpen(false);
  };

  const goToSection = (section) => {
    pendingFocus.current = true;
    setActiveTab(section.id);
  };

  const handleTabKeyDown = (event, index) => {
    const steps = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let nextIndex;
    if (event.key in steps) nextIndex = (index + steps[event.key] + sections.length) % sections.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = sections.length - 1;
    else if (event.key === 'Escape' && contentsOpen) {
      event.preventDefault();
      setContentsOpen(false);
      toggleRef.current?.focus();
      return;
    } else return;
    event.preventDefault();
    setActiveTab(sections[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const isQuiz = currentSection?.id === 'knowledge-check';

  return (
    <div className="nq-reader" ref={readerRef}>
      <header className="nq-reader__top">
        <Link to="/dashboard/learning-paths?track=labs" className="nq-reader__back">
          <FiArrowLeft aria-hidden="true" /> <span>Extra labs</span>
        </Link>
        <div className="nq-reader__meta">
          <span className="nq-reader__duration"><FiClock aria-hidden="true" /> {catalogLesson?.duration || '25 min'}</span>
          <span className="nq-reader__xp" data-technical>+{xpReward} XP</span>
          {lessonCompleted && <span className="nq-reader__done"><FiCheckCircle aria-hidden="true" /> Completed</span>}
        </div>
      </header>

      <div className={`nq-reader__layout${hasIndex ? '' : ' nq-reader__layout--single'}`}>
        {hasIndex && (
          <nav className="nq-reader__index" aria-label="Lesson contents">
            <button
              ref={toggleRef}
              type="button"
              className="nq-reader__toggle"
              aria-expanded={contentsOpen}
              aria-controls={contentsId}
              onClick={() => setContentsOpen((open) => !open)}
            >
              <FiList aria-hidden="true" />
              <span className="nq-reader__toggle-label">Contents</span>
              <span className="nq-reader__toggle-current">{currentSection?.label}</span>
              <FiChevronDown aria-hidden="true" className="nq-reader__chevron" />
            </button>
            <p className="nq-reader__index-title" aria-hidden="true">Contents</p>
            <div
              id={contentsId}
              className="nq-reader__tabs"
              data-open={contentsOpen}
              role="tablist"
              aria-label="Lesson sections"
              aria-orientation="vertical"
            >
              {sections.map((section, index) => {
                const selected = section.id === currentSection?.id;
                return (
                  <button
                    key={section.id}
                    ref={(el) => { tabRefs.current[index] = el; }}
                    id={`${baseId}-tab-${section.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={panelId}
                    tabIndex={selected ? 0 : -1}
                    className="nq-reader__tab"
                    data-read={index < activeIndex || undefined}
                    onClick={() => selectSection(section.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    <span className="nq-reader__tab-num" aria-hidden="true" data-technical>{sectionNumber(index)}</span>
                    <span className="nq-reader__tab-label">{section.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        <div className="nq-reader__main">
          <div className="nq-reader__heading">
            <p className="nq-reader__eyebrow" data-technical>
              {catalogLesson ? `Module ${catalogLesson.moduleId} · Lesson ${catalogLesson.id}` : `Module ${moduleId} · Lesson ${lessonId}`}
              {catalogLesson?.difficulty && <> · {catalogLesson.difficulty}</>}
            </p>
            <h1 id={`${baseId}-title`}>{title}</h1>
            {hasIndex && (
              <div className="nq-reader__progress">
                <span data-technical>Section {activeIndex + 1} of {sections.length}</span>
                <span className="nq-reader__segments" aria-hidden="true">
                  {sections.map((section, index) => <i key={section.id} data-on={index <= activeIndex || undefined} />)}
                </span>
              </div>
            )}
          </div>

          <section
            ref={panelRef}
            id={panelId}
            className="nq-reader__panel"
            role={hasIndex ? 'tabpanel' : undefined}
            aria-labelledby={hasIndex ? `${baseId}-tab-${currentSection?.id}` : undefined}
            tabIndex={-1}
          >
            {hasIndex && currentSection?.id !== 'overview' && <h2 className="nq-reader__section-title">{currentSection?.label}</h2>}

            {isQuiz ? (
              <div className="nq-reader__quiz-wrap">
                {quizQuestions.length === 0 ? (
                  <p className="nq-reader__note">No structured quiz questions were found for this lesson. You can mark the lesson complete below.</p>
                ) : (
                  <form onSubmit={handleQuizSubmit} className="nq-reader__quiz">
                    <p className="nq-reader__note">
                      {mcQuestions.length > 0
                        ? `Answer ${requiredCorrect} of ${mcQuestions.length} multiple choice questions correctly to complete the lesson.`
                        : 'Write your answers, then compare them with the model answers.'}
                    </p>
                    {quizQuestions.map((q) => {
                      const selected = answers[q.id] || '';
                      const graded = quizSubmitted && q.type === 'multiple-choice';
                      const isCorrect = graded && selected === q.correctAnswer;
                      const answerOption = q.options?.find((opt) => opt.id === q.correctAnswer);

                      return (
                        <fieldset key={q.id} className="nq-reader__question" data-result={graded ? (isCorrect ? 'correct' : 'incorrect') : undefined}>
                          <legend>
                            <span className="nq-reader__question-num" data-technical>{q.id}</span>
                            <span>{q.question}</span>
                          </legend>
                          {q.type === 'multiple-choice' ? (
                            <>
                              <div className="nq-reader__options">
                                {q.options.map((opt) => {
                                  let result;
                                  if (graded && opt.id === q.correctAnswer) result = 'answer';
                                  else if (graded && opt.id === selected) result = 'wrong';
                                  return (
                                    <label key={opt.id} className="nq-reader__option" data-result={result}>
                                      <input
                                        type="radio"
                                        name={`q-${q.id}`}
                                        value={opt.id}
                                        checked={selected === opt.id}
                                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                                      />
                                      <span className="nq-reader__option-letter" aria-hidden="true">{opt.id.toUpperCase()}</span>
                                      <span className="nq-reader__option-text"><span className="nq-reader__sr">{opt.id.toUpperCase()}. </span>{opt.text}</span>
                                    </label>
                                  );
                                })}
                              </div>
                              {graded && (
                                <p className="nq-reader__feedback" data-tone={isCorrect ? 'correct' : 'incorrect'}>
                                  {isCorrect ? <FiCheckCircle aria-hidden="true" /> : <FiXCircle aria-hidden="true" />}
                                  <span>
                                    <strong>{isCorrect ? 'Correct.' : selected ? 'Not quite.' : 'No answer.'}</strong>{' '}
                                    {!isCorrect && <>The answer is {q.correctAnswer.toUpperCase()}{answerOption ? `, ${answerOption.text}` : ''}. </>}
                                    {q.explanation && q.explanation.replace(/\.$/, '').toLowerCase() !== answerOption?.text.replace(/\.$/, '').toLowerCase() ? q.explanation : null}
                                  </span>
                                </p>
                              )}
                            </>
                          ) : (
                            <div className="nq-reader__open">
                              <textarea
                                rows={3}
                                aria-label={`Your answer to question ${q.id}`}
                                placeholder="Write your answer to compare with the model answer..."
                                value={selected}
                                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                              />
                              {quizSubmitted && (
                                <p className="nq-reader__model">
                                  <strong>Model answer:</strong> {q.correctAnswer}
                                </p>
                              )}
                            </div>
                          )}
                        </fieldset>
                      );
                    })}
                    <div className="nq-reader__quiz-actions">
                      <button type="submit" className="nq-reader__button nq-reader__button--primary">Check answers</button>
                      {quizSubmitted && mcQuestions.length > 0 && (
                        <p role="status" aria-live="polite" className="nq-reader__score" data-passed={quizPassed || undefined}>
                          <span data-technical>Score: {mcCorrectCount} / {mcQuestions.length}</span>
                          <span>{quizPassed ? 'Passed. The lesson is complete.' : `You need ${requiredCorrect} correct. Review the answers above and try again.`}</span>
                        </p>
                      )}
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <article className="nq-reader__prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {currentSection?.content ?? markdown}
                </ReactMarkdown>
              </article>
            )}

            {currentSection?.id === labSectionId && (
              <div className="nq-reader__lab">
                <LessonLab lessonKey={catalogLesson?.key} />
              </div>
            )}
          </section>

          {hasIndex && (
            <nav className="nq-reader__steps" aria-label="Section navigation">
              {prevSection ? (
                <button type="button" className="nq-reader__step" onClick={() => goToSection(prevSection)}>
                  <FiArrowLeft aria-hidden="true" />
                  <span><span className="nq-reader__step-hint">Previous section</span><span className="nq-reader__step-label">{prevSection.label}</span></span>
                </button>
              ) : <span />}
              {nextSection && (
                <button type="button" className="nq-reader__step nq-reader__step--next" onClick={() => goToSection(nextSection)}>
                  <span><span className="nq-reader__step-hint">Next section</span><span className="nq-reader__step-label">{nextSection.label}</span></span>
                  <FiArrowRight aria-hidden="true" />
                </button>
              )}
            </nav>
          )}

          <footer className="nq-reader__finish" data-complete={lessonCompleted || undefined}>
            {lessonCompleted ? (
              <div className="nq-reader__complete">
                <span className="nq-reader__complete-icon" aria-hidden="true"><FiCheck /></span>
                <div>
                  <h2>Lesson complete</h2>
                  <p><span className="nq-reader__xp" data-technical>+{xpReward} XP</span> added to your progress.</p>
                </div>
              </div>
            ) : (
              <div className="nq-reader__complete nq-reader__complete--pending">
                <div>
                  <h2>Finished reading?</h2>
                  <p>Mark the lesson complete to earn <span className="nq-reader__xp" data-technical>+{xpReward} XP</span>.</p>
                </div>
              </div>
            )}
            <div className="nq-reader__finish-actions">
              {!lessonCompleted && (
                <button type="button" className="nq-reader__button nq-reader__button--gold" onClick={completeLesson}>
                  <FiAward aria-hidden="true" /> Mark lesson complete
                </button>
              )}
              {catalogLesson?.relatedGame && (
                <Link to={`/dashboard/${catalogLesson.relatedGame.slug}`} className="nq-reader__button">
                  <FiPlay aria-hidden="true" /> Practice: {catalogLesson.relatedGame.label}
                </Link>
              )}
              {nextLesson && (
                <Link to={nextLesson.path} className={`nq-reader__button${lessonCompleted ? ' nq-reader__button--primary' : ''}`}>
                  Next: {nextLesson.title} <FiArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
