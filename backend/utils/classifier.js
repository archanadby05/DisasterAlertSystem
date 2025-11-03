export function classifyReport(description) {
    const text = description.toLowerCase();
    let type = "General";
    let severity = "Low";
  
    if (text.includes("fire") || text.includes("burn") || text.includes("smoke")) {
      type = "Fire";
      severity = "High";
    } else if (text.includes("flood") || text.includes("water") || text.includes("overflow")) {
      type = "Flood";
      severity = "Medium";
    } else if (text.includes("quake") || text.includes("tremor") || text.includes("collapse")) {
      type = "Earthquake";
      severity = "High";
    }
  
    return { type, severity };
  }
  