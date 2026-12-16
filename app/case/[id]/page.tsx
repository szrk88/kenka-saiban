'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Scale, Share2, ArrowLeft, CheckCircle2 } from 'lucide-react';

type CaseData = {
  id: string;
  judge_type: string;
  summary: string;
  plaintiff_fault: number;
  defendant_fault: number;
  verdict_title: string;
  main_text: string;
  reasoning: string;
  options: string[];
  votes: number[];
};

const JUDGE_LABELS: Record<string, string> = {
  strict: '⚖️ 厳格ベテラン裁判官',
  okan: '👵 関西オカン裁判官',
  cat: '🐱 気まぐれネコ裁判官',
};

function CaseContent() {
  const params = useParams();
  const router = useRouter();
  const caseId = params.id as string;

  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [votedIndex, setVotedIndex] = useState<number | null>(null);
  const [voting, setVoting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!caseId) return;

    const savedVote = localStorage.getItem(`voted_${caseId}`);
    if (savedVote !== null) {
      setVotedIndex(Number(savedVote));
    }

    const fetchCase = async () => {
      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .eq('id', caseId)
        .single();

      if (!error && data) {
        setCaseData(data as CaseData);
      }
      setLoading(false);
    };

    fetchCase();
  }, [caseId]);

  const handleVote = async (index: number) => {
    if (votedIndex !== null || voting || !caseData) return;
    setVoting(true);

    const { data: updatedVotes, error } = await supabase.rpc('increment_vote', {
      case_id: caseData.id,
      option_index: index,
    });

    if (!error && updatedVotes) {
      setCaseData({ ...caseData, votes: updatedVotes as number[] });
      setVotedIndex(index);
      localStorage.setItem(`voted_${caseData.id}`, String(index));
    }
    setVoting(false);
  };

  const handleShare = async () => {
    if (!caseData) return;
    const url = window.location.href;
    const shareText = `【陪審員募集】${caseData.verdict_title}\nAI判決：相談者${caseData.plaintiff_fault}% vs 相手${caseData.defendant_fault}%\nあなたならどっちに投票する？👇\n${url}`;

    await navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-[#0F172A]">
        <p className="text-sm font-bold animate-pulse">法廷記録を読み込み中…</p>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-4 text-center space-y-4">
        <p className="font-bold text-[#0F172A]">この裁判記録は見つかりませんでした。</p>
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-sm font-bold"
        >
          トップへ戻る
        </button>
      </div>
    );
  }

  const totalVotes = caseData.votes.reduce((sum, v) => sum + v, 0);

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#0F172A] px-4 py-6 flex flex-col items-center">
      <div className="w-full max-w-md space-y-5">
        {/* 上部バー */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#0F172A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>別のケンカを相談</span>
          </button>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
            開廷中
          </span>
        </div>

        {/* カード1：事件の概要 */}
        <section className="rounded-2xl border-2 border-[#0F172A]/15 bg-white p-4 shadow-sm space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#0F172A] text-white text-[11px] font-bold">
            事件の概要
          </span>
          <p className="text-sm leading-relaxed font-medium text-[#0F172A]">
            {caseData.summary}
          </p>
        </section>

        {/* カード2：AI裁判官の暫定判決 */}
        <section className="rounded-2xl bg-[#0F172A] text-white p-5 shadow-md space-y-4">
          <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
            <Scale className="w-4 h-4" />
            <span>{JUDGE_LABELS[caseData.judge_type] || 'AI裁判官の暫定判決'}</span>
          </div>

          <h2 className="text-lg font-extrabold leading-snug text-white">
            {caseData.verdict_title}
          </h2>

          {/* 過失割合グラフ */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-sky-400">相談者 {caseData.plaintiff_fault}%</span>
              <span className="text-rose-400">相手 {caseData.defendant_fault}%</span>
            </div>
            <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-800">
              <div
                style={{ width: `${caseData.plaintiff_fault}%` }}
                className="bg-sky-400 h-full transition-all duration-500"
              />
              <div
                style={{ width: `${caseData.defendant_fault}%` }}
                className="bg-rose-400 h-full transition-all duration-500"
              />
            </div>
          </div>

          {/* 主文枠 */}
          <div className="rounded-xl border border-amber-400/70 bg-amber-500/10 p-3.5">
            <p className="text-xs font-bold text-amber-300 mb-1">【主文】</p>
            <p className="text-sm font-bold leading-relaxed text-white">
              {caseData.main_text}
            </p>
          </div>

          {/* 判決理由 */}
          <p className="text-xs leading-relaxed text-slate-300">
            <span className="font-bold text-white">判決理由：</span>
            {caseData.reasoning}
          </p>
        </section>

        {/* カード3：人間陪審員のワンタップ投票 */}
        <section className="rounded-2xl border-2 border-[#0F172A]/15 bg-white p-4 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F172A]">
              🧑‍⚖️ あなたも陪審員として投票
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
              現在 {totalVotes}人が参加中
            </span>
          </div>

          <div className="space-y-2.5">
            {caseData.options.map((option, idx) => {
              const count = caseData.votes[idx] || 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const isVoted = votedIndex !== null;
              const isMyChoice = votedIndex === idx;

              return (
                <button
                  key={idx}
                  disabled={isVoted || voting}
                  onClick={() => handleVote(idx)}
                  className={`relative w-full overflow-hidden rounded-xl border-2 p-3.5 text-left transition-all ${
                    isMyChoice
                      ? 'border-amber-500 font-extrabold'
                      : 'border-slate-200 hover:border-[#0F172A] font-bold'
                  }`}
                >
                  {/* 投票後の割合バー */}
                  {isVoted && (
                    <div
                      style={{ width: `${pct}%` }}
                      className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                        isMyChoice ? 'bg-amber-200/70' : 'bg-slate-100'
                      }`}
                    />
                  )}

                  <div className="relative flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5">
                      {isMyChoice && <CheckCircle2 className="w-4 h-4 text-amber-600" />}
                      {option}
                    </span>
                    {isVoted && (
                      <span className="text-xs font-extrabold text-slate-700">
                        {pct}% ({count}票)
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* シェアボタン */}
        <button
          onClick={handleShare}
          className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F172A] font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
        >
          <Share2 className="w-4 h-4" />
          <span>
            {copied
              ? 'コピー完了！Threadsに貼り付けてシェアしよう'
              : 'Threadsでシェアして陪審員を呼ぶ'}
          </span>
        </button>
      </div>
    </main>
  );
}

export default function CasePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-[#0F172A]">
          <p className="text-sm font-bold animate-pulse">法廷記録を読み込み中…</p>
        </div>
      }
    >
      <CaseContent />
    </Suspense>
  );
}