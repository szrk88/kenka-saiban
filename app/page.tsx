'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale, Gavel } from 'lucide-react';

const JUDGES = [
  {
    id: 'strict',
    emoji: '⚖️',
    name: '厳格ベテラン',
    desc: '論理と過去の判例で裁く',
  },
  {
    id: 'okan',
    emoji: '👵',
    name: '関西オカン',
    desc: '人情味とユーモアで両成敗',
  },
  {
    id: 'cat',
    emoji: '🐱',
    name: '気まぐれネコ',
    desc: '理不尽かつ可愛い猫基準',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [judgeType, setJudgeType] = useState('strict');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/judge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, judgeType }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'エラーが発生しました');
        setLoading(false);
        return;
      }

      router.push(`/case/${data.id}`);
    } catch {
      setError('通信エラーが発生しました。もう一度お試しください。');
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#0F172A] px-4 py-8 flex flex-col items-center">
      <div className="w-full max-w-md space-y-6">
        {/* ヘッダー */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-100 text-amber-700 mb-1">
            <Gavel className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            みんなのモヤモヤ陪審員裁判所
          </h1>
          <p className="text-xs text-slate-600">
            AIが感情を整理して暫定判決！みんなで白黒つけよう
          </p>
        </header>

        {/* 入力フォーム */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-bold text-[#0F172A]">
              モヤモヤ・ケンカの内容を入力してください
            </label>
            <textarea
              rows={5}
              maxLength={500}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="例：夜中に夫が冷蔵庫のご褒美限定プリンを勝手に食べて、しかも『名前が書いてなかった』と逆ギレしてきました。私が楽しみにしていたのに許せません！"
              className="w-full rounded-xl border-2 border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none"
            />
            <div className="text-right text-xs text-slate-500">
              {content.length} / 500文字
            </div>
          </div>

          {/* 裁判官選択 */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-[#0F172A]">
              裁判官を選ぶ（3つの性格から選択）
            </label>
            <div className="space-y-2.5">
              {JUDGES.map((judge) => {
                const selected = judgeType === judge.id;
                return (
                  <button
                    key={judge.id}
                    type="button"
                    onClick={() => setJudgeType(judge.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${
                      selected
                        ? 'border-amber-500 bg-amber-50/70 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="text-2xl">{judge.emoji}</span>
                    <div>
                      <div className="font-bold text-sm text-[#0F172A]">
                        {judge.name}
                      </div>
                      <div className="text-xs text-slate-600">{judge.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* 開廷ボタン */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-[#0F172A] font-extrabold text-base shadow-md transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Scale className="w-5 h-5 animate-bounce" />
                <span>AI裁判官が証拠を精査中…</span>
              </>
            ) : (
              <>
                <span>🔨 この内容で開廷する！</span>
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}