export interface PricingResult {
    companyName: string;
    totalPrice: number;
    timeCharge: number;
    distanceCharge: number;
    note?: string;
}

export interface PricingStrategy {
    name: string;
    calculate(startTime: Date, endTime: Date, distanceKm: number): PricingResult;
}

export interface CarShareConfig {
    name: string;
    initialCost?: number; // e.g. monthly fee (ignored for this comparison usually, but good to have)
    timeRates: {
        minutes: number; // e.g. 15
        price: number; // e.g. 220
    }[];
    packRates?: {
        hours: number;
        price: number;
        distanceChargeTrigger?: boolean; // if true, distance charge applies when this pack is used
    }[];
    distanceRatePerKm: number;
    distanceChargeTriggerHours?: number; // e.g. 6 hours. If usage > 6h, apply distance charge
}

export interface RentalCarConfig {
    name: string;
    baseRates: {
        hours: number; // up to X hours
        price: number;
    }[];
    overtimeHourlyRate: number;
    distanceRatePerKm?: number; // Usually 0 for standard rental if tank is full, but some have it. We'll assume gas cost or specific distance charge if applicable.
    // For simplicity in this app, we might estimate gas cost or just ignore it for standard rental unless specified.
    // However, user asked for comparison. Standard rentals usually require filling up gas.
    // We will add a "Gas Cost Estimation" option or just a fixed distance rate for comparison fairness if requested.
    // For now, let's stick to the rental fee itself.
}
