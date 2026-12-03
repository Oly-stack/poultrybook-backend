const escapeCsvValue = function (value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "object" && typeof value.toString === "function") {
    value = value.toString();
  }

  if (value instanceof Date) {
    value = value.toISOString();
  }

  value = String(value);

  value = value.replace(/"/g, '""');

  return `"${value}"`;
};

//Convert an array of objects into CSV.
const objectsToCsv = function (records) {
  if (!records || records.length === 0) return "";

  const columns = [
    ...new Set(records.flatMap((record) => Object.keys(record))),
  ];

  const header = columns.map(escapeCsvValue).join(",");

  const rows = records.map((record) => {
    return columns.map((column) => escapeCsvValue(record[column])).join(",");
  });

  return [header, ...rows].join("\n");
};

module.exports = { objectsToCsv };
