import axios from "axios";
const API_URL = "/api/common";

export const getTermsByClass = (classId) => axios.get(`${API_URL}/terms/${classId}`, { withCredentials: true });
export const getDivisionsByClass = (classId) => axios.get(`${API_URL}/divisions/${classId}`, { withCredentials: true });
export const getSubjectsByClass = (classId) => axios.get(`${API_URL}/subjects/${classId}`, { withCredentials: true });
export const getChaptersByClassDivTermSub = (classId,divisionId,TermId,SubjectId) => axios.get(`${API_URL}/get-chapters-list/${classId}/${divisionId}/${TermId}/${SubjectId}`, { withCredentials: true });
export const getTopicsByChapters = (chapterId) => axios.get(`${API_URL}/get-topics-list/${chapterId}`, { withCredentials: true });

export const getClassAndDivByBatch = (batchId) => axios.get(`${API_URL}/get-class-div-using-batch-details/${batchId}`, { withCredentials: true });

export const getClassByBatchIds = (payload) => { return axios.post(`${API_URL}/get-class-using-batch-ids`, payload, { withCredentials: true }); };
export const getDivByBatchIds = (payload) => { return axios.post(`${API_URL}/get-div-using-batch-ids`, payload, { withCredentials: true }); };