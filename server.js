const express = require('express');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

const applianceDB = [
    // --- Lighting & Fans ---
    { id: 1, name: "LED Bulb (7W)", watts: 7 }, { id: 2, name: "Energy Bulb (18W)", watts: 18 },
    { id: 3, name: "Old Bulb (60W)", watts: 60 }, { id: 4, name: "Ceiling Fan", watts: 80 },
    { id: 5, name: "Standing Fan", watts: 100 }, { id: 6, name: "Table Fan", watts: 50 },
    { id: 7, name: "Ox Fan (Industrial)", watts: 250 },
    // --- Cooling & Refrigeration ---
    { id: 8, name: "Inverter AC (1.5HP)", watts: 800 }, { id: 9, name: "Iron AC (1.5HP)", watts: 1600 },
    { id: 10, name: "Inverter AC (1HP)", watts: 600 }, { id: 11, name: "Iron AC (1HP)", watts: 1200 },
    { id: 12, name: "Inverter AC (2HP)", watts: 1200 }, { id: 13, name: "Iron AC (2HP)", watts: 2200 },
    { id: 14, name: "Small Fridge", watts: 120 }, { id: 15, name: "Double Door Fridge", watts: 250 },
    { id: 16, name: "Deep Freezer (Small)", watts: 200 }, { id: 17, name: "Deep Freezer (Large)", watts: 400 },
    { id: 18, name: "Inverter Freezer", watts: 110 },
    // --- Kitchen Appliances ---
    { id: 19, name: "Electric Kettle", watts: 2000 }, { id: 20, name: "Microwave", watts: 1200 },
    { id: 21, name: "Blender", watts: 400 }, { id: 22, name: "Toaster", watts: 800 },
    { id: 23, name: "Sandwich Maker", watts: 750 }, { id: 24, name: "Electric Cooker (1-Plate)", watts: 1500 },
    { id: 25, name: "Induction Cooker", watts: 2000 }, { id: 26, name: "Water Dispenser", watts: 550 },
    // --- Entertainment & Tech ---
    { id: 27, name: "LED TV (32-43 inch)", watts: 60 }, { id: 28, name: "LED TV (50-65 inch)", watts: 120 },
    { id: 29, name: "Plasma TV (Old)", watts: 350 }, { id: 30, name: "Home Theater System", watts: 300 },
    { id: 31, name: "Soundbar", watts: 100 }, { id: 32, name: "DSTV/GOTV Decoder", watts: 20 },
    { id: 33, name: "PS4/PS5 Console", watts: 200 }, { id: 34, name: "Laptop", watts: 65 },
    { id: 35, name: "Desktop PC", watts: 250 }, { id: 36, name: "WiFi Router", watts: 15 },
    // --- Laundry & Water ---
    { id: 37, name: "Electric Iron (Dry)", watts: 1100 }, { id: 38, name: "Steam Iron", watts: 2000 },
    { id: 39, name: "Washing Machine", watts: 500 }, { id: 40, name: "Water Heater", watts: 2500 },
    { id: 41, name: "Water Pump (Sumo)", watts: 750 }, { id: 42, name: "Water Pump (0.5HP)", watts: 375 },
    // --- Personal Care & Misc ---
    { id: 43, name: "Hair Dryer", watts: 1800 }, { id: 44, name: "Hair Clipper", watts: 15 },
    { id: 45, name: "Phone Charger", watts: 15 }, { id: 46, name: "Sewing Machine", watts: 100 },
    { id: 47, name: "Rechargeable Lamp", watts: 10 }, { id: 48, name: "Air Fryer", watts: 1500 },
    { id: 49, name: "Electric Juicer", watts: 300 }, { id: 50, name: "Treadmill", watts: 1500 }
];

const bandRates = { "1": 209.5, "2": 65, "3": 55, "4": 45, "5": 40 };

app.post('/ussd', (req, res) => {
    const { text } = req.body;
    let response = '';
    
    // Safety check: sometimes text might be undefined
    const cleanText = text || '';
    const steps = cleanText.split('*');
    const lastInput = steps[steps.length - 1];

    // --- PRIORITY 1: FINAL REPORT ---
    if (lastInput === '2' && (steps.length - 1) % 5 === 0 && steps.length > 1) {
        const bandRate = bandRates[steps[0]] || 0;
        let totalKwh = 0;

        for (let i = 1; i < steps.length; i += 5) {
            const sTerm = (steps[i] || "").toLowerCase();
            const m = applianceDB.filter(a => a.name.toLowerCase().includes(sTerm)).slice(0, 5);
            const item = m[parseInt(steps[i+1]) - 1];
            const q = parseInt(steps[i+2]) || 0;
            const h = parseInt(steps[i+3]) || 0;
            if (item) totalKwh += (item.watts * q * h) / 1000;
        }

        const cost = totalKwh * 30 * bandRate;
        response = `END NairaPower Report:
Total: ${totalKwh.toFixed(2)}kWh/day
Est. Monthly: N${cost.toLocaleString()}
(Rate: N${bandRate}/kWh)`;
    }
    
    // --- PRIORITY 2: THE FLOW ---
    else if (cleanText === '') {
        response = `CON NairaPower: Select Band\n1. Band A\n2. Band B\n3. Band C\n4. Band D\n5. Band E`;
    } 
    else if (steps.length === 1 || (lastInput === '1' && steps.length % 5 === 1)) {
        response = `CON Search appliance:\n(e.g. AC, Fan, TV)`;
    }
    else if (isNaN(lastInput)) {
        const searchTerm = lastInput.toLowerCase();
        const matches = applianceDB.filter(a => a.name.toLowerCase().includes(searchTerm)).slice(0, 5);
        if (matches.length === 0) response = `CON No match for "${lastInput}". Try again:`;
        else response = `CON Select match:\n` + matches.map((m, i) => `${i + 1}. ${m.name}`).join('\n');
    }
    else if (steps.length % 5 === 3) {
        response = `CON How many of these?`;
    }
    else if (steps.length % 5 === 4) {
        response = `CON Daily usage hours?`;
    }
    else if (steps.length % 5 === 0) {
        response = `CON Device added!\n1. Add another device\n2. Generate Total Report`;
    }

    res.set('Content-Type', 'text/plain');
    res.send(response);
});

// Port configuration: use the environment port or default to 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`NairaPower Sabi-Search Engine Live on port ${PORT}!`);
});