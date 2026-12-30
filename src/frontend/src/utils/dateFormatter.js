import dayjs from "dayjs";

export const formatIndianDate = (date) => {
  if (!date) return "";
  return dayjs(date).format("DD/MM/YYYY");
};

export const formatApiDate = (date) => {
  if (!date) return "";
  return dayjs(date).format("YYYY-MM-DD");
};

export const formatDateTime = (date) => {
  if (!date) return "";
  return dayjs(date).format("DD/MM/YYYY hh:mm A");
};