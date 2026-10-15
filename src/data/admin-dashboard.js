export const demoDashboard = {
  stats: [
    { label: "New orders", value: "12", detail: "4 since yesterday" },
    { label: "In production", value: "18", detail: "2 ready to review" },
    { label: "Revenue this month", value: "LKR 142,500", detail: "Up 12% from last month" },
  ],
  orders: [
    { id: "CP1048", customer: "Sharon Perera", item: "2027 Weekly Planner", status: "New", total: "LKR 7,500" },
    { id: "CP1047", customer: "Ayesha Silva", item: "Hardcover notebook", status: "In production", total: "LKR 4,200" },
    { id: "CP1046", customer: "Nimal Fernando", item: "Personalised planner", status: "Ready", total: "LKR 9,800" },
  ],
  fulfilment: { count: 3, detail: "Three orders are ready to pack and dispatch." },
};
