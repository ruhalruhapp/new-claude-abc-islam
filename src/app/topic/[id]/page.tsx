'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import { BookOpen, ArrowLeft, Brain, Trophy, Lightbulb, ArrowRight, RotateCcw, CheckCircle, XCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getTopicById, getCategories } from '@/lib/topics';
import { getContent } from '@/lib/content';
import { t } from '@/lib/translations';
import { isRTL } from '@/components/layout/LanguagePicker';
import AudioNarrator from '@/components/content/AudioNarrator';
import ImageCard from '@/components/content/ImageCard';
import LanguagePicker from '@/components/layout/LanguagePicker';
import AgeSelector from '@/components/content/AgeSelector';
import type { Topic, AgeLevel } from '@/types';
import ExportModal from '@/components/export/ExportModal';
import QuizModal from '@/components/quiz/QuizModal';
import BadgeBoard from '@/components/gamification/BadgeBoard';

function getText(val: any, locale?: string): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') return (locale && val[locale]) || val.en || Object.values(val)[0] || '';
  return String(val);
}

function getLevelContent(content: any, level: AgeLevel, locale: string): string {
  if (!content) return '';
  const levelData = content[level];
  if (!levelData) return '';
  if (typeof levelData === 'string') return levelData;
  if (typeof levelData === 'object') return levelData[locale] || levelData.en || Object.values(levelData)[0] || '';
  return String(levelData);
}

export default function TopicPage() {
  const params = useParams();
  const router = useRouter();
  const topicId = params.id as string;
  const { locale, ageLevel, markTopicRead, setQuizScore, addBadge } = useAppStore();
  const rtl = isRTL(locale);

  const allContent = useMemo(() => getContent(locale), [locale]);
  const topicMeta = useMemo(() => getTopicById(topicId), [topicId]);
  const topicData = useMemo(() => allContent.find(t => t.id === topicId), [allContent, topicId]);

  const [showQuiz, setShowQuiz] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showBadges, setShowBadges] = useState(false);

  useEffect(() => {
    if (topicId) markTopicRead(topicId);
  }, [topicId, markTopicRead]);

  if (!topicData || !topicMeta) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-500">{t(locale, 'letterNotFound')}</p>
        </div>
      </main>
    );
  }

  const category = getCategories(locale).find(c => c.id === topicMeta.category);
  const content = getLevelContent(topicData.content, ageLevel, locale);
  const title = getText(topicData.title, locale);
  const funFact = getText(topicData.funFact, locale);

  const resetQuiz = () => {
    setShowQuiz(false);
    setCurrentQ(0);
    setSelected(null);
    setShowResult(false);
    setScore(0);
    setFinished(false);
  };

  const startQuiz = () => {
    resetQuiz();
    setShowQuiz(true);
  };

  const handleSelect = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    setShowResult(true);
    if (idx === topicData.quiz[currentQ].correct) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (currentQ < topicData.quiz.length - 1) {
      setCurrentQ(c => c + 1);
      setSelected(null);
      setShowResult(false);
    } else {
      setFinished(true);
      // score is already updated by handleSelect (separate click event + re-render)
      const finalScore = score;
      setQuizScore(topicId, finalScore);
      if (finalScore === topicData.quiz.length) {
        addBadge(`${topicId}-master`);
      }
    }
  };

  return (
    <main className="min-h-screen">
      <nav className="p-4 flex items-center justify-between no-print">
        <div className="flex items-center gap-2">
          <button onClick={() => router.push('/topics')} className="p-2 hover:bg-white/80 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5 text-primary" />
          </button>
          <span className="font-bold text-sm gradient-text hidden sm:block">{t(locale, 'title')}</span>
        </div>
        <div className="flex items-center gap-3">
          <AgeSelector />
          <LanguagePicker />
        </div>
      </nav>

      <div className="px-4 pb-8">
        <div className="max-w-4xl mx-auto">
          {category && (
            <div className="flex items-center gap-2 mb-4 text-sm text-gray-500">
              <span>{category.emoji}</span>
              <span>{typeof category.name === 'string' ? category.name : getText(category.name, locale)}</span>
            </div>
          )}

          <div className="text-center mb-6">
            <span className="text-6xl mb-2 block">{topicMeta.emoji}</span>
            <h1 className="text-3xl md:text-4xl font-extrabold gradient-text mb-2">{title}</h1>
          </div>

          <ImageCard
            src={topicData.image}
            alt={title}
            icon={topicMeta.emoji}
          />

          <div className="mt-6 p-6 bg-white/80 rounded-2xl card-shadow">
            <div className="flex items-center justify-between mb-4">
              <AudioNarrator text={content} />
            </div>
            <p className="text-lg leading-relaxed whitespace-pre-line">{content}</p>
          </div>

          <div className="mt-4 p-4 bg-accent/10 border-2 border-accent/30 rounded-2xl">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold text-accent">{t(locale, 'funFact')}</span>
                <p className="mt-1 text-gray-700">{funFact}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pb-12 no-print">
        <div className="max-w-4xl mx-auto flex flex-wrap gap-3 justify-center">
          <button
            onClick={startQuiz}
            className="flex items-center gap-2 px-5 py-3 bg-success text-white rounded-xl font-bold card-shadow hover:scale-105 active:scale-95 transition-transform"
          >
            <Brain className="w-5 h-5" />
            {t(locale, 'takeQuiz')}
          </button>

          <ExportModal content={topicData ? [topicData] : []} currentTopicId={topicId} />

          <button
            onClick={() => setShowBadges(true)}
            className="flex items-center gap-2 px-5 py-3 bg-accent text-white rounded-xl font-bold card-shadow hover:scale-105 active:scale-95 transition-transform"
          >
            <Trophy className="w-5 h-5" />
            {t(locale, 'badges')}
          </button>
        </div>
      </div>

      {showBadges && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowBadges(false)}>
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm card-shadow" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold gradient-text">{t(locale, 'yourBadges')}</h3>
              <button onClick={() => setShowBadges(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <XCircle className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <BadgeBoard />
          </div>
        </div>
      )}

      {showQuiz && topicData?.quiz && (
        <QuizModal
          questions={topicData.quiz}
          letter={topicMeta?.emoji || ''}
          onComplete={(score) => {
            setQuizScore(topicId, score);
            if (score === topicData.quiz.length) {
              addBadge(`${topicId}-master`);
            }
            setShowQuiz(false);
          }}
          onClose={() => setShowQuiz(false)}
        />
      )}
    </main>
  );
}
