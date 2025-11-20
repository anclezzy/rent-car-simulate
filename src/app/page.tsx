'use client';

import React, { useState } from 'react';
import { InputForm } from '@/components/InputForm';
import { ComparisonResult } from '@/components/ComparisonResult';
import { strategies } from '@/lib/pricing';
import { PricingResult } from '@/types/pricing';

export default function Home() {
  const [results, setResults] = useState<PricingResult[]>([]);

  const handleCalculate = (start: Date, end: Date, distance: number) => {
    const calculatedResults = strategies.map(strategy =>
      strategy.calculate(start, end, distance)
    );
    setResults(calculatedResults);
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl mb-4">
            レンタカー・カーシェア料金比較
          </h1>
          <p className="text-lg text-gray-600">
            利用時間と距離を入力して、主要サービスの料金を一括比較
          </p>
        </div>

        <InputForm onCalculate={handleCalculate} />

        <ComparisonResult results={results} />
      </div>
    </main>
  );
}
