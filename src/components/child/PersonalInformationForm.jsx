import { getPersonalInformationForm } from "../../redux/slices/dynamicForm/personalInfoFormSlice";
import { getStage1 } from "../../redux/slices/stage1Sclice";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState, useMemo } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { PenNibStraight } from "@phosphor-icons/react";
import baseURL from "../../utils/baseUrl";
import axios from "axios";
import FormWizard from "./FormWizard";
import FormStageHeader from "./FormStageHeader";
import FormStageFooter from "./FormStageFooter";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { getRegistrationNo } from "../../redux/slices/registrationNo";
import { getStaffId } from "../../redux/slices/dynamicForm/editByStaffSlice";
import { useReducer } from "react";
import "../../assets/css/personalinformationstage.css";

const PersonalInformationForm = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const reg_no = useSelector((state) => state?.registrationNo?.reg_no);
    const staff_id = useSelector((state) => state?.staff?.staff_id);
    const [reistrationData, setReistrationData] = useState(null);

    useEffect(() => {
        let fetchData = async () => {
            try {
                if (reg_no) {
                    console.log('in registration get regsitration by reg no api called')
                    let { data } = await axios.get(`${baseURL}/api/personal-information/reg_no/${reg_no}`)
                    setReistrationData(data?.data)
                    console.log('registration data is:', data?.data)
                }
            }
            catch (err) {

            }
        }
        fetchData()

    }, [])


    let step = searchParams.get("step") || searchParams.get("current_step")
    step = Number(step) || 2


    const wholeForm = useSelector(
        (state) => state?.personalInfoForms?.personalInfoForm?.data
    );



    let personalFormfields = wholeForm?.find(elem => elem.name === 'Personal Information')?.fields || [];


    let initialValues = useMemo(() => {

        const values = {
            first_name: "", last_name: "", father_name: "", class: "", division: "", contact_number: "",
            email: "", password: "", dob: "", blood_group: ""
        };

        personalFormfields.forEach(elem => {

            values[elem.name] = "";
        })

        return values;
    }, [personalFormfields]);

    initialValues = reistrationData || initialValues;
    const validationSchema = Yup.object(
        personalFormfields.reduce((schema, field) => {

            schema[field.name] = Yup.string().required(`${field.label} is required`);


            return schema;
        },
            {
                first_name: Yup.string().required("First name is required"),
                last_name: Yup.string().required("Last name is required"),
                class: Yup.string().required("class is required"),
                division: Yup.string().required("division is required"),
                contact_number: Yup.string().required("contact is required"),
                father_name: Yup.string().required("father name is required"),
                email: Yup.string().required("email is required"),
                password: Yup.string().required("password is required"),
                dob: Yup.string().required("password is required"),
                blood_group: Yup.string().required("blood group is required"),

            })
    );

    console.log('registration data:', reistrationData)

    return (
        <div className="form-stage-page">
            <FormStageHeader
                currentStep={2}
                title="Personal Information"
                regNo={reg_no}
            >
                {!staff_id ? <button
                    type="Next"
                    className="pi-header-btn"
                    onClick={() => navigate('/')}

                >
                    <Icon icon="mdi:logout" width="16" />
                    Logout
                </button> :

                    <button
                        type="Next"
                        className="pi-header-btn"
                        onClick={() => navigate('/dashboard/admission/form-conform')}

                    >
                        <Icon icon="mdi:arrow-left" width="16" />
                        Back to AdminDashboard
                    </button>}
            </FormStageHeader>
            <main className="form-stage-main">
                <div className="form-stage-wizard">
                    <FormWizard currentStep={step} />
                </div>
                <div className="pi-form">
                    <div className="pi-form-head">
                        <h2 className="pi-form-title">Personal Information</h2>
                        <p className="pi-form-note">
                            Locked fields come from registration. Fill the remaining details to continue.
                        </p>
                    </div>

                    <Formik
                        initialValues={initialValues}
                        enableReinitialize={true}
                        // validationSchema={validationSchema}
                        onSubmit={async (values, { resetForm }) => {
                            try {
                                const payload = { ...values };// this thing i used beacuse when edit created and updated date come
                                delete payload?.createdAt;
                                delete payload?.updatedAt;
                                console.log('submitting values is:', values)
                                let { data } = await axios.put(`${baseURL}/api/personal-information/reg_no/${reg_no}`, payload)
                                if(!staff_id){
                                let formStatusPayload = { current_step: 3, reg_no: reg_no }
                                await axios.post(`${baseURL}/api/form-status/upsert`, formStatusPayload)
                                }
                                alert("Form updated successfully!")
                                navigate('/educational-detail-stage?step=3')

                            }
                            catch (err) {
                                console.log('error is:', err)
                            }
                           
                        }}


                    >
                        {({ isSubmitting }) => (
                            <Form>
                                <div className="pi-form-body">
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-first_name">First Name</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:account-circle-outline" width="20" />
                                            </span>
                                            <Field id="pi-first_name" name="first_name" type="text" className="pi-input" disabled />
                                        </div>
                                        <ErrorMessage
                                            name="first_name"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-last_name">Last Name</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:account-outline" width="20" />
                                            </span>
                                            <Field id="pi-last_name" name="last_name" type="text" className="pi-input" disabled />
                                        </div>

                                        <ErrorMessage
                                            name="last_name"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-father_name">Father Name</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:human-male" width="20" />
                                            </span>
                                            <Field id="pi-father_name" name="father_name" type="text" className="pi-input" disabled />
                                        </div>

                                        <ErrorMessage
                                            name="father_name"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-class">Class</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:school-outline" width="20" />
                                            </span>
                                            <Field id="pi-class" name="class" type="text" className="pi-input" disabled />
                                        </div>
                                        <ErrorMessage
                                            name="class"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-division">Division</label>
                                        <div className="pi-control">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:google-classroom" width="20" />
                                            </span>
                                            <Field id="pi-division" name="division" type="text" className="pi-input" placeholder="Enter division" />
                                        </div>
                                        <ErrorMessage
                                            name="division"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-contact_number">Contact Number</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:phone-outline" width="20" />
                                            </span>
                                            <Field id="pi-contact_number" name="contact_number" type="text" className="pi-input" disabled />
                                        </div>
                                        <ErrorMessage
                                            name="contact_number"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-email">Email</label>
                                        <div className="pi-control is-locked">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:email-outline" width="20" />
                                            </span>
                                            <Field id="pi-email" name="email" type="email" className="pi-input" disabled />
                                        </div>
                                        <ErrorMessage
                                            name="email"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-dob">Date of birth</label>
                                        <div className="pi-control">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:calendar-outline" width="20" />
                                            </span>
                                            <Field id="pi-dob" name="dob" type="text" className="pi-input" placeholder="Enter date of birth" />
                                        </div>
                                        <ErrorMessage
                                            name="dob"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>
                                    <div className="pi-field">
                                        <label className="pi-label" htmlFor="pi-blood_group">Blood group</label>
                                        <div className="pi-control">
                                            <span className="pi-control-icon">
                                                <Icon icon="mdi:water-outline" width="20" />
                                            </span>
                                            <Field id="pi-blood_group" name="blood_group" type="text" className="pi-input" placeholder="Enter blood group" />
                                        </div>
                                        <ErrorMessage
                                            name="blood_group"
                                            component="div"
                                            className="pi-error"
                                        />

                                    </div>

                                    {/* {personalFormfields.map((elem, indx) => (
                                    <div className="col-3 mb-3" key={indx}>
                                        <label className="form-label">{elem.label}</label>

                                        {elem.type === "dropdown" ? (
                                            <Field as="select" name={elem.name} className="form-select">
                                                <option value="">{elem.placeholder}</option>
                                                {elem.options?.map((opt, index) => (
                                                    <option key={opt.index} value={opt.value}>
                                                        {opt.value}
                                                    </option>
                                                ))}
                                            </Field>
                                        ) : (
                                            <Field
                                                name={elem.name}
                                                className="form-control"
                                                placeholder={elem.placeholder}
                                            />
                                        )}

                                        <ErrorMessage
                                            name={elem.name}
                                            component="div"
                                            className="text-danger mt-1"
                                        />
                                    </div>
                                ))} */}
                                </div>
                                <div className="pi-form-actions">
                                    <p className="pi-next">
                                        <Icon icon="mdi:arrow-right-circle-outline" width="20" />
                                        <span>Next step: <strong>Educational Details</strong></span>
                                    </p>
                                    <button
                                        type="Next"
                                        className="pi-submit"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Icon icon="line-md:loading-loop" width="18" />
                                                Saving...
                                            </>
                                        ) : (
                                            <>
                                                Next
                                                <Icon icon="mdi:arrow-right" width="18" />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </Form>
                        )}
                    </Formik>
                </div>
            </main>
            <FormStageFooter />
        </div>
    );
};

export default PersonalInformationForm;
