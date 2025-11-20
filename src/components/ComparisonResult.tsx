import React from 'react';
import { PricingResult } from '@/types/pricing';

interface ComparisonResultProps {
    results: PricingResult[];
}

export const ComparisonResult: React.FC<ComparisonResultProps> = ({ results }) => {
    // Sort by price ascending
    const sortedResults = [...results].sort((a, b) => a.totalPrice - b.totalPrice);

    if (results.length === 0) return null;

    return (
        <div className="space-y-6 mt-8">
            <h2 className="text-2xl font-bold text-gray-800">比較結果</h2>
            <div className="grid grid-cols-1 gap-4">
                {sortedResults.map((result, index) => (
                    <div
                        key={result.companyName}
                        className={`relative p-6 rounded-xl border transition-all ${index === 0
                                ? 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200 shadow-lg scale-[1.01]'
                                : 'bg-white border-gray-200 shadow-sm hover:shadow-md'
                            }`}
                    >
                        {index === 0 && (
                            <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-lg">
                                最安値
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                            <div className="flex-1">
                                <h3 className="text-xl font-bold text-gray-900">{result.companyName}</h3>
                                {result.note && <p className="text-sm text-gray-500 mt-1">{result.note}</p>}
                            </div>

                            <div className="text-right">
                                <div className="text-3xl font-extrabold text-gray-900">
                                    ¥{result.totalPrice.toLocaleString()}
                                </div>
                                <div className="text-sm text-gray-500 mt-1">
                                    (時間: ¥{result.timeCharge.toLocaleString()} + 距離: ¥{result.distanceCharge.toLocaleString()})
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
