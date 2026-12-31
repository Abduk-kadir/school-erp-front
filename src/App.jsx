import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import RouteScrollToTop from "./helper/RouteScrollToTop";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const MasterLayout = lazy(() => import("./masterLayout/MasterLayout"));

const ModuleMaster=lazy(() => import("./pages/AdminPages/AccessPermission/ModuleMaster"))
const RolePermission=lazy(() => import("./pages/AdminPages/AccessPermission/RolePermission"))
const PersonalPermission=lazy(() => import("./pages/AdminPages/AccessPermission/PersonalPermission"))

//importing admission module
const ClassPage = lazy(() => import("./pages/ClassPage"));
const MonthPage=lazy(() => import("./pages/AdminPages/master/MonthPage"));
import SemesterPage from "./pages/AdminPages/master/SemesterPage";
import StudentTypePage from "./pages/AdminPages/master/StudentTypePage";
const GenderPage=lazy(() => import("./pages/AdminPages/master/GenderPage"));
const TitlePage=lazy(() => import("./pages/AdminPages/master/TitlePage"));

const AcademicYearPage = lazy(() => import("./pages/AcademicYearPage"));
const DivisionPage = lazy(() => import("./pages/DivisionPage"));
const CarsoulPage = lazy(() => import("./pages/AdminPages/master/CarsoulPage"));
const OtherCarsoulPage = lazy(() => import("./pages/AdminPages/master/OtherCarsoulPage"));
const ClassDivisionPage = lazy(() => import("./pages/AdminPages/master/ClassDivisionPage"));
const CastPage = lazy(() => import("./pages/CastMasterPage"));
const AddAboutSchoolPage=lazy(() => import("./pages/AdminPages/academic/AddAboutSchoolPage"))
const EmployeePage = lazy(() => import("./pages/EmployeePage"));
const RolePage = lazy(() => import("./pages/RolePage"));
const PhisallyDisablePage = lazy(() => import("./pages/PyisallyDisablePage"));
const BatchPage=lazy(() => import("./pages/AdminPages/master/BatchPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
import StaffLoginPage from "./pages/StaffLoginPage"
const HolidayMasterPage = lazy(() =>
  import("./pages/AdminPages/academic/HolidayMasterPage")
);
const EventMasterPage = lazy(() =>
  import("./pages/AdminPages/academic/EventMasterPage")
);

const DepartmentPage=lazy(() => import("./pages/AdminPages/master/DepartmentPage"))
const DesignationPage=lazy(() => import("./pages/AdminPages/master/DesignationPage"))


const StagePage = lazy(() => import("./pages/stagePage"));
const FiledTypePage = lazy(() => import("./pages/FieldTypePae"));
const AllFiledPage = lazy(() => import("./pages/AllFieldPage"));
const OptionValuePage = lazy(() => import("./pages/OptionValuePage"));

const StaffRegistrationPage = lazy(() => import("./pages/AdminPages/staff/staffRegistrationPage"));
const AllStaffPage = lazy(() => import("./pages/AdminPages/staff/AllStaffPage"));

const AdminDashBoardPage = lazy(() =>
  import("./pages/AdminPages/AdminDashBoardPage")
);
const PersonalInformationForm = lazy(() =>
  import("./components/child/PersonalInformationForm")
);
const SubjectPage = lazy(() =>
  import("./pages/AdminPages/SubjectMaster/subjectPage")
);
const AssignSubjectPage = lazy(() =>
  import("./pages/AdminPages/SubjectMaster/AssignSubjectPage")
);

const AssignSubjectStudent=lazy(() =>
  import("./pages/AdminPages/SubjectMaster/AssignSubjectStudent")
);
const AddDocumentPage = lazy(() =>
  import("./pages/AdminPages/master/documentMaster/addDocumentPage")
);
const AssignDocumentPage = lazy(() =>
  import("./pages/AdminPages/master/documentMaster/assignDocumentPage")
);
const ProgramPage = lazy(() =>
  import("./pages/AdminPages/SubjectMaster/ProgramPage")
);

const DeclarationPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/DeclarationPage")
);
const FormSettingPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/FormSettingPage")
);
const FormInstructionPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/FormInstructionPage")
);

const InstitutePage = lazy(() =>
  import("./pages/AdminPages/setting/InstitutePage")
);
const Registration = lazy(() => import("./components/child/Registration"));
const SubjectStage = lazy(() => import("./components/child/SubjectStage"));
const AddmissionConformPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/AddmissionConformPage")
);
const SeatAllotmentPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/SeatAllotmentPage")
);

//academic module importing here
const StudentPage = lazy(() =>
  import("./pages/AdminPages/academic/StudentPage")
);
const StudentBulkUpdatePage = lazy(() =>
  import("./pages/AdminPages/academic/StudentBulkUpdatePage")
);
const TakeInAndOutAttendancePage = lazy(() =>import("./pages/AdminPages/academic/TakeInAndOutAttendancePage"))
const TakeSubjectwiseAttendancePage=lazy(() =>import("./pages/AdminPages/academic/TakeSubjectwiseAttendance"))
const InAndOutDetailReportPage = lazy(() =>
  import("./pages/AdminPages/academic/InAndOutDetailReportPage")
);
const StaffInAndOutPage = lazy(() =>import("./pages/AdminPages/staff/StaffInAndOutPage"))
const InAndOutSummaryReportPage = lazy(() =>import("./pages/AdminPages/academic/InAndOutSummaryReportPage"))
const InAndOutMonthlyReportPage = lazy(() =>import("./pages/AdminPages/academic/InAndOutMonthlyReportPage"))

const NotificationPage = lazy(() =>import("./pages/AdminPages/academic/NotificationPage"))
const DiaryPage = lazy(() =>import("./pages/AdminPages/academic/DiaryPage"))
const NotesPage = lazy(() =>import("./pages/AdminPages/academic/NotesPage"))
const AboutSchoolPage = lazy(() =>import("./pages/studentPages/aboutSchoolPage"))
const AssignmentPage = lazy(() =>import("./pages/AdminPages/academic/AssignmentPage"))
const TimetablePage = lazy(() =>import("./pages/AdminPages/academic/TimetablePage"))
const NotesReportPage = lazy(() =>import("./pages/AdminPages/academic/NotesReportPage"))
const AssignmentReportPage = lazy(() =>import("./pages/AdminPages/academic/AssignmentReportPage"))
const TimetableReportPage = lazy(() =>import("./pages/AdminPages/academic/TimetableReportPage"))
const NotificationReportPage = lazy(() =>import("./pages/AdminPages/NotificationReportPage"))
const DiaryReportPage = lazy(() =>import("./pages/AdminPages/academic/DiaryReportPage"))
const ChapterMasterPage = lazy(() =>import("./pages/AdminPages/academic/ChapterMasterPage"))
const AddSyllabusPage = lazy(() =>import("./pages/AdminPages/academic/AddSyllabusPage"))
const SyllabusTrackingReportPage = lazy(() =>import("./pages/AdminPages/academic/SyllabusTrackingReportPage"))
const SyllabusSummaryReportPage = lazy(() =>import("./pages/AdminPages/academic/SyllabusSummaryReportPage"))


//ending here academic module 

const DocumentStage = lazy(() => import("./components/child/DocumentStage"));
const DeclarationStage = lazy(() =>
  import("./components/child/DeclarationStage")
);
const ParentParticularStage = lazy(() =>
  import("./components/child/ParentParticularStage")
);
const EducationalDetailStage = lazy(() =>
  import("./components/child/EducationalDetailStage")
);
const TransportDetailStage = lazy(() =>
  import("./components/child/TransportDetailStage")
);
const OtherInformationStage = lazy(() =>
  import("./components/child/OtherInformationStage")
);
const RoutePage = lazy(() => import("./pages/AdminPages/transport/RoutePage"));
const SubRoutePage = lazy(() =>
  import("./pages/AdminPages/transport/SubRoutePage")
);
const CompletedStage = lazy(() => import("./components/child/CompletedStage"));
const ClassFiledPage = lazy(() => import("./pages/ClassFieldPage"));


const StudentLayout = lazy(() => import("./studentLayout/StudentLayout"));
const StudentDashboard = lazy(() =>
  import("./pages/studentPages/StudentDashboardPage")
);
const StudentFee = lazy(() =>
  import("./components/child/student/StudentFee")
);
const StudentDiaryPage=lazy(() => import("./pages/studentPages/StudentDiaryPage"))
const StudentNotesPage=lazy(() => import("./pages/studentPages/StudentNotesPage"))
const StudentEventPage=lazy(() => import("./pages/studentPages/StudentEventPage"))
const HolidayPage=lazy(() => import("./pages/studentPages/HolidayPage"))
const StudentAttendancePage=lazy(() => import("./pages/studentPages/StudentAttendancePage"))
const EmergencyContactPage=lazy(() => import("./pages/studentPages/EmergencyContactPage"))
const StudentProfilePage=lazy(() => import("./pages/studentPages/StudentProfilePage"))
const StudentCreateTicketPage=lazy(() => import("./pages/studentPages/StudentCreateTicketPage"))
const StudentTicketListPage=lazy(() => import("./pages/studentPages/StudentTicketListPage"))
const StudentTicketDetailsPage=lazy(() => import("./pages/studentPages/StudentTicketDetailsPage"))
const PreodicTest=lazy(() => import("./components/child/student/PreodicTest"))

const ClasswiseSchoolPage = lazy(() =>
  import("./pages/AdminPages/classwiseSchool/classwiseSchoolPage")
);
const AllStageShown = lazy(() =>
  import("./components/child/admissionMaster.jsx/AllStageShown")
);
const StudentAdmissionStatus = lazy(() =>
  import("./components/child/student/StudentAdmissionStatus")
);

const AddmissionFormStatusReport = lazy(() =>
  import("./pages/AdminPages/admissionMaster/AddmissionFormStatusReport")
);
const AddmissionFormAcceptReport = lazy(() =>
  import("./pages/AdminPages/admissionMaster/AdmissionFormAcceptReport")
);
const DownloadStudentDataPage = lazy(() =>
  import("./pages/AdminPages/admissionMaster/DownloadStudentDataPage")
);
//end admission module importing here

//importing fee module
const PaymentSettingPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/paymentSettingPage")
);
const AddBankPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/AddBankPage")
);
const BankDetailPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/BankDetailPage")
);
const FeeTypePage = lazy(() =>
  import("./pages/AdminPages/feeMaster/FeeTypePage")
);
const FeeGroupPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/FeeGroupPage")
);
const FeeHeadPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/FeeHeadPage")
);
const FinePage = lazy(() =>
  import("./pages/AdminPages/feeMaster/FinePage")
);
const AssignedFinedPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/AssignedFinedPage")
);



const SplitAdmissionFeePage = lazy(() =>
  import("./pages/AdminPages/admissionfee/SplitAdmissionFeePage")
);
const SplitAcademicFeePage = lazy(() =>
  import("./pages/AdminPages/academifee/SplitAcademicFeePage")
);
const SplitCanteenFeePage = lazy(() =>
  import("./pages/AdminPages/canteenfee/SplitCanteenPage")
);


const FeeGroupPricingPage = lazy(() =>
  import("./pages/AdminPages/feeMaster/FeeGroupPricingPage")
);

const AcacademicOnlineFeeReportPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcacademicOnlineFeeReportPage")
);

const AcacademicOfflineFeeReportPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcadmicOfflinePaymentReport")
);
const AcademicUnpaidAndPaidReportPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcademicUnpaidAndPaidReportPage")
);
const AcademicSummaryFeeReportPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcademicSummaryFeeReportPage")
);
const AcademicAllFeeTransactionPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcademicAllFeeTransactionPage")
);
const AcademicFeeCollectPage = lazy(() =>
  import("./pages/AdminPages/academifee/AcademicFeeCollectPage")
);


const DownLoadRecieptPage = lazy(() =>
  import("./pages/AdminPages/academifee/DownLoadRecieptPage")
);

const AdmissionOnlineFeeReportPage = lazy(() =>
  import("./pages/AdminPages/admissionfee/AcacademicOnlineFeeReportPage")
);
const AdmissionOfflinePaymentReportPage = lazy(() =>
  import("./pages/AdminPages/admissionfee/AcadmicOfflinePaymentReport")
);
const AdmissionUnpaidAndPaidReportPage = lazy(() =>
  import("./pages/AdminPages/admissionfee/AcademicUnpaidAndPaidReportPage")
);
const AdmissionAllFeeTransactionPage = lazy(() =>
  import("./pages/AdminPages/admissionfee/AdmissionAllFeeTransactionPage")
);

const CollectAdmissionPage = lazy(() =>
  import("./pages/AdminPages/admissionfee/CollectAdmissionPage")
);

const TransportOnlineFeeReportPage = lazy(() =>
  import("./pages/AdminPages/transportfee/TransportOnlineFeeReportPage")
);
const TransportOfflinePaymentReportPage = lazy(() =>
  import("./pages/AdminPages/transportfee/TransportOfflinePaymentReport")
);
const TransportUnpaidAndPaidReportPage = lazy(() =>
  import("./pages/AdminPages/transportfee/TransportUnpaidAndPaidReportPage")
);
const TransportAllFeeTransactionPage = lazy(() =>
  import("./pages/AdminPages/transportfee/TransportAllFeeTransactionPage")
);
const CollectTransportFeePage = lazy(() =>
  import("./pages/AdminPages/transportfee/CollectTransportFeePage")
);

const CanteenOfflinePaymentReportPage = lazy(() =>
  import("./pages/AdminPages/canteenfee/CanteenOfflinePaymentReport")
);
const CanteenOnlineFeeReportPage = lazy(() =>
  import("./pages/AdminPages/canteenfee/CanteenOnlineFeeReportPage")
);
const CanteenUnpaidAndPaidReportPage = lazy(() =>
  import("./pages/AdminPages/canteenfee/CanteenUnpaidAndPaidReportPage")
);
const CanteenAllFeeTransactionPage = lazy(() =>
  import("./pages/AdminPages/canteenfee/CanteenAllFeeTransactionPage")
);
const CollectCanteenFeePage = lazy(() =>
  import("./pages/AdminPages/canteenfee/CollectCanteenFeePage")
);

const AcademicFinePage = lazy(() => import("./pages/AdminPages/academifee/AcademicFinePage"))
const ErrorPage = lazy(() => import("./pages/AdminPages/error/ErrorPage"))
const PrivacyPolicyPage = lazy(() => import("./pages/PrivacyPolicy"))

//preodic test module importing here
const PreodicTestPage=lazy(() => import("./pages/AdminPages/preodic/PreodicTestPage"))
const PreodicMarksEntryPage=lazy(() => import("./pages/AdminPages/preodic/PreodicMarksEntry"))

//examination module importing here
const GradeScalePage = lazy(() => import("./pages/examination/GradeScalePage"))
const ComponentPage = lazy(() => import("./pages/examination/ComponentPage"))
const AssesmentTypePage = lazy(() => import("./pages/examination/AssesmentType"))
const TermPage = lazy(() => import("./pages/examination/TermPage"))
const ExamPage = lazy(() => import("./pages/examination/ExamPage"))
const ExamSubjectPage = lazy(() => import("./pages/examination/ExamSubjectPage"))
const ExamnamePage = lazy(() => import("./pages/examination/ExamnamePage"))
const ExamconfigurationPage = lazy(() => import("./pages/examination/Examconfiguration"))
const MarksEntryPage = lazy(() => import("./pages/examination/MarksEntryPage"))
const AddDescriptiveRemarkPage = lazy(() => import("./pages/examination/AddDescriptiveRemark"))
const AssignDescriptiveRemarkPage=lazy(() => import("./pages/examination/AssignDescriptiveRemarkPage"))
const AddMarksPage = lazy(() => import("./pages/examination/AddMarks"))
const TestingPage = lazy(() => import("./pages/TestingPage"));
const GenarateResultPage = lazy(() => import("./pages/examination/GenarateResultPage"))
const DownloadMarkSheetReport = lazy(() => import("./pages/examination/DownloadMarkSheetReport"))
const ReportPage = lazy(() => import("./pages/examination/ReportPage"))
const EditResultDescriptiveRemark = lazy(() => import("./pages/examination/EditResultDescriptiveRemark"))
const WorkingDayAssignmentMaster = lazy(() => import("./pages/examination/WorkingDayAssignmentMaster"))
const WorkingDayImportAndExportPage = lazy(() => import("./pages/examination/WorkingDayImportAndExportPage"))
const PersonalityQuestionPage = lazy(() => import("./pages/examination/PersonalityQuestion"))
const PersonalityAnswerPage = lazy(() => import("./pages/examination/PersonalityAnswer"))
const AssignPersonalityQuestionAnstoClassPage = lazy(() => import("./pages/examination/AssignPersonalityQuestionAnstoClass"))
const MarkPersonalityQuestiontoStudent = lazy(() => import("./pages/examination/MarkPersonalityQuestiontoStudent"))
const EditMarkedPersonalityQuestiontoStudent = lazy(() => import("./pages/examination/EditMarkedPersonalityQuestiontoStudent"))
const VisitorsPage = lazy(() => import("./pages/visitor/VisitorsPage"))
const AddVisitorVisitPage = lazy(() => import("./pages/visitor/AddVisitorVisitPage"))
const VisitorVisitReportPage = lazy(() => import("./pages/visitor/VisitorVisitReportPage"))
const EmployeeToDoPage = lazy(() => import("./pages/todolistandreminder/EmployeeToDoPage"))
const TicketCategoryPage = lazy(() => import("./pages/ticketmanagement/TicketCategoryPage"))
const TicketCategoryAssignmentPage = lazy(() => import("./pages/ticketmanagement/TicketCategoryAssignmentPage"))
const CreateTicketPage = lazy(() => import("./pages/ticketmanagement/CreateTicketPage"))
const TicketListPage = lazy(() => import("./pages/ticketmanagement/TicketListPage"))
const TicketDetailsPage = lazy(() => import("./pages/ticketmanagement/TicketDetailsPage"))
const FeedbackCategoryPage = lazy(() => import("./pages/feedbackmanagement/FeedbackCategoryPage"))
const FeedbackFormPage = lazy(() => import("./pages/feedbackmanagement/FeedbackFormPage"))
const FeedbackQuestionPage = lazy(() => import("./pages/feedbackmanagement/FeedbackQuestionPage"))
const FeedbackAssignmentPage = lazy(() => import("./pages/feedbackmanagement/FeedbackAssignmentPage"))
const FeedbackReportPage = lazy(() => import("./pages/feedbackmanagement/FeedbackReportPage"))
const TeacherFeedbackListPage = lazy(() => import("./pages/feedbackmanagement/TeacherFeedbackListPage"))
const TeacherFeedbackInstructionsPage = lazy(() => import("./pages/feedbackmanagement/TeacherFeedbackInstructionsPage"))
const TeacherFeedbackStartPage = lazy(() => import("./pages/feedbackmanagement/TeacherFeedbackStartPage"))
const LeadsPage = lazy(() => import("./pages/leadmanagement/LeadsPage"))
const FollowUpsPage = lazy(() => import("./pages/leadmanagement/FollowUpsPage"))
const FollowUpDetailsPage = lazy(() => import("./pages/leadmanagement/FollowUpDetailsPage"))
const AddSourcePage = lazy(() => import("./pages/leadmanagement/AddSourcePage"))
const routeFallback = (
  <div className="d-flex justify-content-center align-items-center p-5">
    <div className="spinner-border text-primary" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
  </div>
);

function App() {
  let user = true;
  return (
    <BrowserRouter>
      <RouteScrollToTop />
      <Suspense fallback={routeFallback}>
        <Routes>
          <Route>
          <Route path="/" element={<Navigate to="/student-login" replace />} />
            <Route path="/registration" element={<Registration />} />
            <Route path="/staff-registration" element={<StaffRegistrationPage />} />
            <Route path="/student-login" element={<LoginPage />} />
            <Route path="/login" element={<StaffLoginPage />} />
            <Route
              path="/personal-information"
              element={<PersonalInformationForm />}
            />
            <Route
              path="/educational-detail-stage"
              element={<EducationalDetailStage />}
            />
            <Route path="/subject-stage" element={<SubjectStage />} />
            <Route
              path="/parent-particular-stage"
              element={<ParentParticularStage />}
            />
            <Route
              path="/transport-detail-stage"
              element={<TransportDetailStage />}
            />
            <Route
              path="/other-information-stage"
              element={<OtherInformationStage />}
            />
            <Route path="/declaration-stage" element={<DeclarationStage />} />
            <Route path="/document-stage" element={<DocumentStage />} />
            <Route path="/complete-stage" element={<CompletedStage />} />
            <Route path="dashboard" element={<MasterLayout />}>
              {/*admin route*/}
              <Route index element={<AdminDashBoardPage />} />
              <Route path="employee-master" element={<EmployeePage />} />
              <Route path="class-master" element={<ClassPage />} />
              <Route path="batch-master" element={<BatchPage />} />
              <Route path="semester-master" element={<SemesterPage />} />
              <Route path="month-master" element={<MonthPage />}/>
              <Route path="student-type-master" element={<StudentTypePage />} />
              <Route path="academic-year-master" element={<AcademicYearPage />} />
              <Route path="division-master" element={<DivisionPage />} />
              <Route path="class-division-master" element={<ClassDivisionPage />} />
              <Route path="cast-master" element={<CastPage />} />
              <Route path="role-master" element={<RolePage />} />
              <Route path="gender-master" element={<GenderPage />} />
              <Route path="phisally-disable" element={<PhisallyDisablePage />} />
              <Route path="holiday-master" element={<HolidayMasterPage />} />
              <Route path="event-master" element={<EventMasterPage />} />
              <Route path='department-master' element={<DepartmentPage />} />
              <Route path='designation-master' element={<DesignationPage />} />
              <Route path='title-master' element={<TitlePage/>}/>
              <Route path='carsoul-master' element={<CarsoulPage />} />
              <Route path='other-carsoul-master' element={<OtherCarsoulPage />} />
              <Route path="add-about-school" element={<AddAboutSchoolPage />} />
              <Route
                path="admission-form-master/stages"
                element={<StagePage />}
              />
              <Route
                path="admission-form-master/filed-type"
                element={<FiledTypePage />}
              />
              <Route
                path="admission-form-master/stages"
                element={<StagePage />}
              />
              <Route
                path="admission-form-master/Field"
                element={<AllFiledPage />}
              />
              <Route
                path="admission-form-master/field-values"
                element={<OptionValuePage />}
              />
              <Route
                path="admission-form-master/class-field"
                element={<ClassFiledPage />}
              />
              <Route path="subject" element={<SubjectPage />} />
              <Route path="assign-subject" element={<AssignSubjectPage />} />
              <Route path="assign-subject-student" element={<AssignSubjectStudent />} />

              
              <Route path="program" element={<ProgramPage />} />
              <Route
                path="document-master/add-document"
                element={<AddDocumentPage />}
              />
              <Route
                path="document-master/assign-document"
                element={<AssignDocumentPage />}
              />
              <Route path="setting">
                <Route path="institute" element={<InstitutePage />} />
              </Route>

              <Route path="admission-report">
                <Route
                  path="form-status-report"
                  element={<AddmissionFormStatusReport />}
                />
                <Route
                  path="form-accept-report"
                  element={<AddmissionFormAcceptReport />}
                />
              </Route>

              <Route path="admission">
                <Route path="add-declaration" element={<DeclarationPage />} />
                <Route path="form-instruction" element={<FormInstructionPage />} />
                <Route path="form-setting" element={<FormSettingPage />} />
                <Route path="form-conform" element={<AddmissionConformPage />} />
                <Route path="seat-allotment" element={<SeatAllotmentPage />} />
                <Route path="view-accept" element={<AllStageShown />} />
                
                <Route path="split-admission-fee" element={<SplitAdmissionFeePage />} />
                <Route
                  path="online-admission-payment"
                  element={<AdmissionOnlineFeeReportPage />}
                />
                <Route
                  path="offline-admission-payment"
                  element={<AdmissionOfflinePaymentReportPage />}
                />
                <Route
                  path="all-transaction-admission-payment"
                  element={<AdmissionAllFeeTransactionPage />}
                />
                <Route path="collect-admission-fee" element={<CollectAdmissionPage />} />
              </Route>

             

              <Route path="academic">
                <Route path='student' element={<StudentPage/>} />
                <Route path="download-student-data" element={<DownloadStudentDataPage />} />
                <Route path="student-detail-bulk-update" element={<StudentBulkUpdatePage />} />
                <Route path="in-out-attendance" element={<TakeInAndOutAttendancePage />} />
                <Route path="lecture-wise-attendance" element={<TakeSubjectwiseAttendancePage />} />

                <Route path="in-out-attendance-detail-report"  element={<InAndOutDetailReportPage />} />
                <Route path="in-out-attendance-summary-report"  element={<InAndOutSummaryReportPage />} />
                <Route path="in-out-attendance-monthly-report"  element={<InAndOutMonthlyReportPage/>} />
                <Route path="in-out-attendance-yearly-report"  element={<InAndOutDetailReportPage />} />
                <Route path="send-notification" element={<NotificationPage />} />
                <Route path="send-diary" element={<DiaryPage />} />
                <Route path="send-notes" element={<NotesPage />} />
                <Route path="send-assignment" element={<AssignmentPage />} />
                <Route path="send-time-table" element={<TimetablePage />} />
                <Route path="notes-report" element={<NotesReportPage />} />
                <Route path="view-notes" element={<NotesReportPage />} />
                <Route path="view-assignment" element={<AssignmentReportPage />} />
                <Route path="view-time-table" element={<TimetableReportPage />} />
               <Route path="view-notification" element={<NotificationReportPage />} />
               <Route path="view-diary" element={<DiaryReportPage />} />
                <Route path="chapter-master" element={<ChapterMasterPage />} />
                <Route path="add-syllabus" element={<AddSyllabusPage />} />
                <Route path="syllabus-tracking-report" element={<SyllabusTrackingReportPage />} />
                <Route path="syllabus-summary-report" element={<SyllabusSummaryReportPage />} />
              </Route>

              <Route path="bus-fee">
                <Route
                  path="online-bus-payment"
                  element={<TransportOnlineFeeReportPage />}
                />
                <Route
                  path="offline-bus-payment"
                  element={<TransportOfflinePaymentReportPage />}
                />
                <Route
                  path="paid-and-unpaid-report"
                  element={<TransportUnpaidAndPaidReportPage />}
                />
                <Route
                  path="all-transaction-bus-payment"
                  element={<TransportAllFeeTransactionPage />}
                />
                <Route path="collect-bus-fee" element={<CollectTransportFeePage />} />
              </Route>

              <Route path="academic-fee">
                <Route path="split-academic-fee" element={<SplitAcademicFeePage />} />
                <Route
                  path="online-academic-payment"
                  element={<AcacademicOnlineFeeReportPage />}
                />
                <Route
                  path="offline-academic-payment"
                  element={<AcacademicOfflineFeeReportPage />}
                />

                <Route
                  path="paid-and-unpaid-report"
                  element={<AcademicUnpaidAndPaidReportPage />}
                />
                <Route
                  path="fees-summary-academic-report"
                  element={<AcademicSummaryFeeReportPage />}
                />
                <Route
                  path="all-transaction-academic-payment"
                  element={<AcademicAllFeeTransactionPage />}
                />
                <Route path="academic-fine" element={<AcademicFinePage />} />
                <Route
                  path="download-student-bulk-reciept"
                  element={<DownLoadRecieptPage />}
                />

                <Route path="collect-academic-fee" element={<AcademicFeeCollectPage />} />
              </Route>
              <Route path="canteen-fee">
                <Route path="split-canteen-fee" element={<SplitCanteenFeePage />} />
                <Route
                  path="online-canteen-payment"
                  element={<CanteenOnlineFeeReportPage />}
                />
                <Route
                  path="offline-canteen-payment"
                  element={<CanteenOfflinePaymentReportPage />}
                />
                <Route
                  path="paid-and-unpaid-report"
                  element={<CanteenUnpaidAndPaidReportPage />}
                />
                <Route
                  path="all-transaction-canteen-payment"
                  element={<CanteenAllFeeTransactionPage />}
                />
                <Route path="collect-canteen-fee" element={<CollectCanteenFeePage />} />
              </Route>
              <Route path="transport">
                <Route path="add-route" element={<RoutePage />} />
                <Route path="assign-sub-route" element={<SubRoutePage />} />
                
              </Route>
              <Route path="visitor">
                <Route path="visitors" element={<VisitorsPage />} />
                <Route path="add-visitor-visit" element={<AddVisitorVisitPage />} />
                <Route path="visitor-visit-report" element={<VisitorVisitReportPage />} />
              </Route>
              <Route path="todo-list-and-reminder">
                <Route path="employee-todo" element={<EmployeeToDoPage />} />
              </Route>
              <Route path="ticket-management">
                <Route path="category-list" element={<TicketCategoryPage />} />
                <Route path="category-assignment-list" element={<TicketCategoryAssignmentPage />} />
                <Route path="create-ticket" element={<CreateTicketPage />} />
                <Route path="ticket-list" element={<TicketListPage />} />
                <Route path="tickets/:id" element={<TicketDetailsPage />} />
              </Route>
              <Route path="feedback-management">
                <Route path="categories" element={<FeedbackCategoryPage />} />
                <Route path="forms" element={<FeedbackFormPage />} />
                <Route path="questions" element={<FeedbackQuestionPage />} />
                <Route path="assignment-settings" element={<FeedbackAssignmentPage />} />
                <Route path="download-reports" element={<FeedbackReportPage />} />
                <Route path="teacher-feedback/list" element={<TeacherFeedbackListPage />} />
                <Route path="teacher-feedback/:formId/instructions" element={<TeacherFeedbackInstructionsPage />} />
                <Route path="teacher-feedback/:formId/start/:assignmentId" element={<TeacherFeedbackStartPage />} />
              </Route>
              <Route path="lead-management">
                <Route path="leads" element={<LeadsPage />} />
                <Route path="follow-ups" element={<FollowUpsPage />} />
                <Route path="follow-up-details" element={<FollowUpDetailsPage />} />
                <Route path="add-source" element={<AddSourcePage />} />
              </Route>
              <Route path="class-wise-school" element={<ClasswiseSchoolPage />} />
              <Route path="staff-master" element={<AllStaffPage />} />
              <Route path="staff-in-and-out">
                <Route path="detail-report" element={<StaffInAndOutPage />} />
              </Route>
              <Route path="accounts">
                <Route path="fee-master">
                  <Route path="payment-setting" element={<PaymentSettingPage />} />
                  <Route path="add-bank" element={<AddBankPage />} />
                  <Route path="add-bank-detail" element={<BankDetailPage />} />
                  <Route path="add-fees-type" element={<FeeTypePage />} />
                  <Route path="add-fee-head" element={<FeeHeadPage />} />
                  <Route path="add-fee-group" element={<FeeGroupPage />} />
                  <Route path="fee-group-pricing" element={<FeeGroupPricingPage />} />
                  <Route path='fine' element={<FinePage />} />
                  <Route path='assigned-fine' element={<AssignedFinedPage />} />
                  
                </Route>
              </Route>
              <Route path='preodic'>
                <Route path='periodic-test' element={<PreodicTestPage />} />
                <Route path='marks-entry' element={<PreodicMarksEntryPage />} />
              </Route>
              <Route path="examination">

                <Route path="grade-scale" element={<GradeScalePage />} />
                <Route path="component" element={<ComponentPage />} />
                <Route path="assessment-type" element={<AssesmentTypePage />} />
                <Route path="term" element={<TermPage />} />
                <Route path="exam-name" element={<ExamnamePage />} />
                <Route path="exam" element={<ExamPage />} />
                <Route path="exam-subject" element={<ExamSubjectPage />} />
                <Route path="exam-configuration" element={<ExamconfigurationPage />} />
                <Route path="marks-entry" element={<MarksEntryPage />} />
                <Route path="descriptive-remark-master" element={<AddDescriptiveRemarkPage />} />
                <Route path="assign-result-descriptive-remark" element={<AssignDescriptiveRemarkPage />} />
                <Route path="edit-result-descriptive-remark" element={<EditResultDescriptiveRemark />} />
                <Route path="personality-question-master" element={<PersonalityQuestionPage />} />
                <Route path="personality-answer-master" element={<PersonalityAnswerPage />} />
                <Route path="assign-personality-question-to-class" element={<AssignPersonalityQuestionAnstoClassPage />} />
                <Route path="mark-personality-question-to-student" element={<MarkPersonalityQuestiontoStudent />} />
                <Route path="edit-and-view-personality-question-to-student-list" element={<EditMarkedPersonalityQuestiontoStudent />} />
                <Route path="generate-result" element={<GenarateResultPage />} />
                <Route path="add-marks-to-student/:markentryid" element={<AddMarksPage />} />
                <Route path="pre-exam-setting-testing" element={<TestingPage />} />
                <Route path="report" element={<ReportPage />} />
                <Route path="working-day-assignment-master" element={<WorkingDayAssignmentMaster />} />
                <Route path="download-mark-sheet-report" element={<DownloadMarkSheetReport />} />
                <Route path="working-day-import-and-export" element={<WorkingDayImportAndExportPage />} />
              </Route>
              <Route path="access-permission">
                <Route path="module-list" element={<ModuleMaster />} />
                <Route
                  path="role-access-permission"
                  element={<RolePermission />}
                />
                <Route
                  path="personal-access-permission"
                  element={<PersonalPermission />}
                />
              </Route>
              <Route path="error-logs" element={<ErrorPage />} />

              {/*admin route end*/}
            </Route>

            {/*student route start*/}

            <Route path="studentdashboard" element={<StudentLayout />}>
              {/*admin route*/}
              <Route index element={<StudentDashboard />} />
              <Route
                path="admission-accept-status"
                element={<StudentAdmissionStatus />}
              />
              <Route
                path="dues-fees"
                element={<StudentFee />}
              />
              <Route path='notes' element={<StudentNotesPage />} />
              <Route path='event' element={<StudentEventPage />} />
              <Route path='holiday' element={<HolidayPage />} />
              <Route path='about-school' element={<AboutSchoolPage />} />
              <Route path='attendance' element={<StudentAttendancePage />} />
              <Route path='emergency-contact' element={<EmergencyContactPage />} />
              <Route path='profile' element={<StudentProfilePage />}/>
              <Route path='periodic-test' element={<PreodicTest />}/>
              <Route path="ticket-list" element={<StudentTicketListPage />} />
              <Route path="create-ticket" element={<StudentCreateTicketPage />} />
              <Route path="tickets/:id" element={<StudentTicketDetailsPage />} />
              <Route path=":slug" element={<StudentDiaryPage />} />
              {/* student  route end*/}
            </Route>
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
