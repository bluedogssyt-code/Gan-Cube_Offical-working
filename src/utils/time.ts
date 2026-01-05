export const formatSeconds = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remaining = (seconds % 60).toFixed(2).padStart(5, "0");
  return `${minutes}:${remaining}`;
};
