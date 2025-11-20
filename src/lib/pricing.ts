import { PricingResult, PricingStrategy } from '@/types/pricing';

// Helper to calculate duration in minutes
const getDurationMinutes = (start: Date, end: Date) => {
    return Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60));
};

// Generic Car Share Strategy
export class CarShareStrategy implements PricingStrategy {
    constructor(
        public name: string,
        private timeUnitMinutes: number,
        private timeUnitPrice: number,
        private distanceRate: number,
        private distanceChargeTriggerHours: number = 0, // 0 means always apply if > 0 distance. But usually it's "after 6 hours" etc.
        private packs: { hours: number; price: number; distanceChargeAlways?: boolean }[] = []
    ) { }

    calculate(startTime: Date, endTime: Date, distanceKm: number): PricingResult {
        const durationMinutes = getDurationMinutes(startTime, endTime);
        const durationHours = durationMinutes / 60;

        // Simple logic: Find best pack or use time unit
        // Note: Real logic is complex (combinations of packs + extension).
        // We will implement a simplified "Best Fit" logic.

        let bestPrice = Infinity;
        let bestTimeCharge = 0;
        let bestDistanceCharge = 0;

        // 1. Pure time unit calculation
        const units = Math.ceil(durationMinutes / this.timeUnitMinutes);
        const timeUnitCost = units * this.timeUnitPrice;

        // Distance charge logic for time unit
        // Usually for short term, distance charge might be 0 for some companies (like Times < 6h)
        // But if distanceChargeTriggerHours is set, we check.
        let distanceCost = 0;
        if (durationHours >= this.distanceChargeTriggerHours) {
            distanceCost = distanceKm * this.distanceRate;
        }

        if (timeUnitCost + distanceCost < bestPrice) {
            bestPrice = timeUnitCost + distanceCost;
            bestTimeCharge = timeUnitCost;
            bestDistanceCharge = distanceCost;
        }

        // 2. Check Packs
        // Sort packs by hours desc
        const sortedPacks = [...this.packs].sort((a, b) => b.hours - a.hours);

        for (const pack of sortedPacks) {
            if (durationHours <= pack.hours) {
                // This pack covers the time.
                // Check distance rule for this pack
                let packDistanceCost = 0;
                if (pack.distanceChargeAlways || durationHours >= this.distanceChargeTriggerHours) {
                    packDistanceCost = distanceKm * this.distanceRate;
                }

                const total = pack.price + packDistanceCost;
                if (total < bestPrice) {
                    bestPrice = total;
                    bestTimeCharge = pack.price;
                    bestDistanceCharge = packDistanceCost;
                }
            } else {
                // Time exceeds pack. Need extension.
                // Extension is usually calculated by time unit.
                const extendedMinutes = durationMinutes - (pack.hours * 60);
                const extensionUnits = Math.ceil(extendedMinutes / this.timeUnitMinutes);
                const extensionCost = extensionUnits * this.timeUnitPrice;

                let packDistanceCost = 0;
                // If using a pack usually implies distance charge if the pack itself or total time triggers it.
                // For Times, if you use a pack, distance charge applies? 
                // Actually Times: <6h = 0 distance charge. >6h = distance charge for ALL distance.
                // Let's stick to the triggerHours logic.
                if (durationHours >= this.distanceChargeTriggerHours || pack.distanceChargeAlways) {
                    packDistanceCost = distanceKm * this.distanceRate;
                }

                const total = pack.price + extensionCost + packDistanceCost;
                if (total < bestPrice) {
                    bestPrice = total;
                    bestTimeCharge = pack.price + extensionCost;
                    bestDistanceCharge = packDistanceCost;
                }
            }
        }

        return {
            companyName: this.name,
            totalPrice: bestPrice,
            timeCharge: bestTimeCharge,
            distanceCharge: bestDistanceCharge,
        };
    }
}

// Generic Rental Car Strategy
export class RentalCarStrategy implements PricingStrategy {
    constructor(
        public name: string,
        private baseRates: { hours: number; price: number }[], // e.g. 6h: 5000, 12h: 6000, 24h: 8000
        private hourlyOvertime: number,
        private dailyOvertime: number, // Cost for extra days
        private estimatedGasCostPerKm: number = 15 // Rough estimate for comparison
    ) { }

    calculate(startTime: Date, endTime: Date, distanceKm: number): PricingResult {
        const durationMinutes = getDurationMinutes(startTime, endTime);
        const durationHours = durationMinutes / 60;

        let timeCharge = 0;

        // Find fit
        // If <= 24h, find smallest block
        // If > 24h, calculate days + remaining

        const days = Math.floor(durationHours / 24);
        const remainingHours = durationHours % 24;

        if (days > 0) {
            // Base for days
            // Usually 24h rate * days
            const rate24h = this.baseRates.find(r => r.hours === 24)?.price || 0;
            timeCharge += rate24h * days;
        }

        if (remainingHours > 0) {
            // Find best rate for remaining hours
            // Sort rates by hours asc
            const sortedRates = [...this.baseRates].sort((a, b) => a.hours - b.hours);
            let found = false;
            for (const rate of sortedRates) {
                if (remainingHours <= rate.hours) {
                    timeCharge += rate.price;
                    found = true;
                    break;
                }
            }
            if (!found) {
                // Exceeds largest block (usually 24h, but we handled days above). 
                // If remaining > max block (unlikely if max is 24), add hourly.
                // But here remainingHours < 24.
                // If no block fits (e.g. only defined 6, 12, 24 and we have 5h -> fits 6).
                // If we have weird case, just add hourly overtime.
                timeCharge += Math.ceil(remainingHours) * this.hourlyOvertime;
            }
        }

        // Gas calculation
        // Rental cars usually require full tank return.
        // We estimate this cost for fair comparison with car share (which includes gas).
        const distanceCharge = distanceKm * this.estimatedGasCostPerKm;

        return {
            companyName: this.name,
            totalPrice: timeCharge + distanceCharge,
            timeCharge,
            distanceCharge,
            note: '(推定ガソリン代含む)',
        };
    }
}

// Definitions
export const strategies: PricingStrategy[] = [
    // --- Car Shares ---
    new CarShareStrategy(
        'Times Car (Basic)',
        15, 220, 16, 6, // 15min 220yen, 16yen/km, trigger > 6h
        [
            { hours: 6, price: 4290 },
            { hours: 12, price: 5500, distanceChargeAlways: true },
            { hours: 24, price: 6600, distanceChargeAlways: true },
        ]
    ),
    new CarShareStrategy(
        'Mitsui Car Shares (Basic)', // Old Careco
        10, 150, 18, 6, // 10min 150yen (approx for compact), 18yen/km, trigger > 6h
        [
            { hours: 6, price: 4080 },
            { hours: 12, price: 5700, distanceChargeAlways: true },
            { hours: 24, price: 7300, distanceChargeAlways: true },
        ]
    ),
    new CarShareStrategy(
        'Orix Car Share (Basic)',
        15, 220, 16, 6,
        [
            { hours: 6, price: 4200 },
            { hours: 12, price: 5500, distanceChargeAlways: true },
            { hours: 24, price: 6700, distanceChargeAlways: true },
        ]
    ),
    new CarShareStrategy(
        'Kariteco (Basic)',
        15, 220, 16, 6, // Assuming similar to others for demo
        [
            { hours: 6, price: 3800 }, // Slightly cheaper maybe?
        ]
    ),
    new CarShareStrategy(
        'Toyota Share (Basic)',
        15, 220, 16, 6,
        [
            { hours: 6, price: 4000 },
        ]
    ),
    new CarShareStrategy(
        'EveryGo (Honda)',
        15, 200, 17, 0, // Distance charge often always applies or different logic. Let's assume always for EveryGo demo or similar.
        [
            { hours: 8, price: 3780, distanceChargeAlways: true },
        ]
    ),

    // --- Rental Cars ---
    // Prices are rough estimates for Compact class (e.g. Vitz/Yaris/Fit)
    new RentalCarStrategy(
        'Toyota Rental (Compact)',
        [
            { hours: 6, price: 5500 },
            { hours: 12, price: 7150 },
            { hours: 24, price: 8800 },
        ],
        1100, 7700
    ),
    new RentalCarStrategy(
        'Nippon Rental (Compact)',
        [
            { hours: 6, price: 6050 },
            { hours: 12, price: 7260 },
            { hours: 24, price: 9000 }, // estimates
        ],
        1100, 7700
    ),
    new RentalCarStrategy(
        'Orix Rental (Compact)',
        [
            { hours: 6, price: 5390 },
            { hours: 12, price: 6000 }, // campaign?
            { hours: 24, price: 7700 },
        ],
        1100, 6600
    ),
];
