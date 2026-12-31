import React from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { Icon } from '@iconify/react/dist/iconify.js';
import FormWizard from './FormWizard';
import FormStageHeader from './FormStageHeader';
import FormStageFooter from './FormStageFooter';
import axios from 'axios';
import baseURL from '../../utils/baseUrl';
import { useNavigate } from "react-router-dom";
import { setRegistrationNo } from '../../redux/slices/registrationNo';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { getRegistrationNo } from "../../redux/slices/registrationNo";
import { useState } from 'react';
import '../../assets/css/registrationstage.css';


const registrationSchema = Yup.object().shape({
  last_name: Yup.string()
    .trim()
    .min(2, 'Too short')
    .max(50, 'Too long')
    .required('Sir Name is required'),

  first_name: Yup.string()
    .trim()
    .min(2, 'Too short')
    .max(50, 'Too long')
    .required('First Name is required'),

  father_name: Yup.string()
    .trim()
    .min(2, 'Too short')
    .max(80, 'Too long')
    .required('Father Name is required'),

  mother_name: Yup.string()
    .trim()
    .min(2, 'Too short')
    .max(80, 'Too long')
    .required('Mother Name is required'),

  class: Yup.string().required('Please select the class'),

  student_type: Yup.string().required('Please select student type'),

  cast: Yup.string().required('Please select cast'),

  gender: Yup.string().required('Gender is required'),

  email: Yup.string()
    .email('Invalid email format')
    .required('Email is required'),

  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),

  contact_number: Yup.string()
    .matches(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian contact number')
    .required('Contact Number is required'),

 // otpVerified: Yup.boolean().oneOf([true], 'Please verify OTP'),
});

const Registration = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate();
  const reg_no = useSelector((state) => state?.registrationNo?.reg_no);
  const [reistrationData, setReistrationData] = React.useState(null);
  const [allClasses, setClasses] = useState([])
  const [studentTypes, setStudentTypes] = useState([])
  const [castes, setCastes] = useState([])
  const [genders, setGenders] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  console.log('registration no:', reg_no)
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

  useEffect(() => {
    let fetchData = async () => {
      const [classesRes, studentTypesRes, castesRes, gendersRes] = await Promise.allSettled([
        axios.get(`${baseURL}/api/classes`),
        axios.get(`${baseURL}/api/studenttypes`),
        axios.get(`${baseURL}/api/castes`),
        axios.get(`${baseURL}/api/genders`),
      ])

      if (classesRes.status === 'fulfilled') {
        setClasses(classesRes.value?.data?.data || [])
      }
      if (studentTypesRes.status === 'fulfilled') {
        setStudentTypes(studentTypesRes.value?.data?.data || [])
      }
      if (castesRes.status === 'fulfilled') {
        setCastes(castesRes.value?.data?.data || [])
      }
      if (gendersRes.status === 'fulfilled') {
        setGenders(gendersRes.value?.data?.data || [])
      }
    }
    fetchData()

  }, [])

  return (
    <div className='form-stage-page'>
      <FormStageHeader
        currentStep={1}
        title="Student Registration"
        icon="mdi:account-school-outline"
        regNo={reg_no}
      />
      <main className="form-stage-main">
        <div className="form-stage-wizard">
          <FormWizard currentStep={1} />
        </div>
        <div className="reg-form">

          <div className="reg-form-head">
            <h2 className="reg-form-title">Registration</h2>
            <p className="reg-form-note">
              Fields marked with <span className="reg-required">*</span> are required
            </p>
          </div>
          <Formik
            enableReinitialize={true}
            initialValues={{
              last_name: reistrationData?.last_name || '',
              first_name: reistrationData?.first_name || '',
              father_name: reistrationData?.father_name || '',
              mother_name: reistrationData?.mother_name || '',
              class: reistrationData?.class || '',
              student_type: reistrationData?.student_type != null && reistrationData?.student_type !== '' ? String(reistrationData.student_type) : '',
              cast: reistrationData?.cast != null && reistrationData?.cast !== '' ? String(reistrationData.cast) : '',
              gender: reistrationData?.gender != null && reistrationData?.gender !== '' ? String(reistrationData.gender) : '',
              email: reistrationData?.email || '',
              password: reistrationData?.password || '',
              contact_number: reistrationData?.contact_number || '',
            }}
            validationSchema={registrationSchema}
            onSubmit={async (values, { setSubmitting, resetForm }) => {
              try {
                if (!reistrationData) {
                  let { data } = await axios.post(`${baseURL}/api/personal-information`, values)
                  let formStatusPayload = { current_step: 2, reg_no: Number(data?.data?.reg_no) }
                  console.log('formStatusPayload:', formStatusPayload)
                  await axios.post(`${baseURL}/api/form-status/upsert`, formStatusPayload)
                  dispatch(setRegistrationNo({ reg_no: data?.data?.reg_no }))
                  alert("Form submitted successfully!")
                  navigate(`/personal-information?current_step=2`);
                }
                if (reistrationData) {
                  let { data } = await axios.put(`${baseURL}/api/personal-information/reg_no/${reg_no}`, values)
                  alert("Form updated successfully!")
                  navigate(`/personal-information?current_step=2`);
                }
              }
              catch (err) {
                console.log('error is:', err)
                alert("Error submitting form. Please try again.")
              }
            }}
          >
            {({ isSubmitting, values, setFieldValue }) => (
              <Form>
                <div className="reg-form-body">
                  {/* Sir Name → assuming surname / last name */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-last_name">
                      Sir Name <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:account-outline" width="20" />
                      </span>
                      <Field
                        id="reg-last_name"
                        type="text"
                        name="last_name"
                        className="reg-input"
                        placeholder="Enter Sir Name / Surname"
                      />
                    </div>
                    <ErrorMessage name="last_name" component="div" className="reg-error" />
                  </div>

                  {/* First Name */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-first_name">
                      First Name <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:account-circle-outline" width="20" />
                      </span>
                      <Field
                        id="reg-first_name"
                        type="text"
                        name="first_name"
                        className="reg-input"
                        placeholder="Enter First Name"
                      />
                    </div>
                    <ErrorMessage name="first_name" component="div" className="reg-error" />
                  </div>

                  {/* Father Name */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-father_name">
                      Father Name <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:human-male" width="20" />
                      </span>
                      <Field
                        id="reg-father_name"
                        type="text"
                        name="father_name"
                        className="reg-input"
                        placeholder="Enter Father's Name"
                      />
                    </div>
                    <ErrorMessage name="father_name" component="div" className="reg-error" />
                  </div>

                  {/* Mother Name */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-mother_name">
                      Mother Name <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:human-female" width="20" />
                      </span>
                      <Field
                        id="reg-mother_name"
                        type="text"
                        name="mother_name"
                        className="reg-input"
                        placeholder="Enter Mother's Name"
                      />
                    </div>
                    <ErrorMessage name="mother_name" component="div" className="reg-error" />
                  </div>

                  {/* Class selection */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-class">
                      Class <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:school-outline" width="20" />
                      </span>
                      <Field as="select" id="reg-class" name="class" className="reg-input">
                        <option value="">Select Class</option>
                        {allClasses.map(elem => (
                          <option key={elem.id} value={elem.id}>{elem.class_name}</option>
                        ))}
                      </Field>
                    </div>
                    <ErrorMessage name="class" component="div" className="reg-error" />
                  </div>

                  {/* Student Type */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-student_type">
                      Student Type <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:account-tag-outline" width="20" />
                      </span>
                      <Field as="select" id="reg-student_type" name="student_type" className="reg-input">
                        <option value="">Select student type</option>
                        {studentTypes.map(elem => (
                          <option key={elem.id} value={elem.id}>{elem.studenttype}</option>
                        ))}
                      </Field>
                    </div>
                    <ErrorMessage name="student_type" component="div" className="reg-error" />
                  </div>

                  {/* Cast */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-cast">
                      Cast <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:account-group-outline" width="20" />
                      </span>
                      <Field as="select" id="reg-cast" name="cast" className="reg-input">
                        <option value="">Select cast</option>
                        {castes.map(elem => (
                          <option key={elem.id} value={elem.id}>{elem.value}</option>
                        ))}
                      </Field>
                    </div>
                    <ErrorMessage name="cast" component="div" className="reg-error" />
                  </div>

                  {/* Gender */}
                  <div className="reg-field">
                    <span className="reg-label" id="reg-gender-label">
                      Gender <span className="reg-required">*</span>
                    </span>
                    <div className="gender-group" role="radiogroup" aria-labelledby="reg-gender-label">
                      {genders.map((elem) => {
                        const genderValue = String(elem.id);
                        return (
                          <label
                            key={elem.id}
                            htmlFor={`gender-${elem.id}`}
                            className={`gender-pill ${
                              values.gender === genderValue ? "is-active" : ""
                            }`}
                          >
                            <Field
                              as="input"
                              type="radio"
                              name="gender"
                              id={`gender-${elem.id}`}
                              value={genderValue}
                            />
                            <span className="gender-pill-text">{elem.gender_name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <ErrorMessage name="gender" component="div" className="reg-error" />
                  </div>

                  {/* Email */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-email">
                      Email <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:email-outline" width="20" />
                      </span>
                      <Field
                        id="reg-email"
                        type="email"
                        name="email"
                        className="reg-input"
                        placeholder="Enter Email"
                        aria-describedby="reg-email-hint"
                      />
                    </div>
                    <ErrorMessage name="email" component="div" className="reg-error" />
                    <p className="reg-hint" id="reg-email-hint">Mails are sent to this email</p>
                  </div>

                  {/* Password */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-password">
                      Password <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:lock-outline" width="20" />
                      </span>
                      <Field
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        className="reg-input"
                        placeholder="Enter password"
                        aria-describedby="reg-password-hint"
                      />
                      <button
                        type="button"
                        className="reg-password-toggle"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        <Icon icon={showPassword ? "mdi:eye-off-outline" : "mdi:eye-outline"} width="20" />
                      </button>
                    </div>
                    <ErrorMessage name="password" component="div" className="reg-error" />
                    <p className="reg-hint" id="reg-password-hint">Use this password to log in later</p>
                  </div>

                  {/* contact_number + OTP section */}
                  <div className="reg-field">
                    <label className="reg-label" htmlFor="reg-contact_number">
                      Contact Number <span className="reg-required">*</span>
                    </label>
                    <div className="reg-control">
                      <span className="reg-control-icon">
                        <Icon icon="mdi:phone-outline" width="20" />
                      </span>
                      <Field
                        id="reg-contact_number"
                        type="tel"
                        name="contact_number"
                        className="reg-input"
                        placeholder="Enter 10-digit number"
                        aria-describedby="reg-contact-hint"
                      />
                      <button
                        type="button"
                        className="reg-otp-btn"
                        onClick={() => {
                          alert(`OTP would be sent to: ${values.contact_number}`);
                        }}
                      >
                        <Icon icon="mdi:shield-key-outline" width="16" />
                        Send OTP
                      </button>
                    </div>
                    <ErrorMessage name="contact_number" component="div" className="reg-error" />
                    <p className="reg-hint" id="reg-contact-hint">Messages are sent to this number</p>
                  </div>

                  {/* For simplicity — in real app you would show OTP input after sending */}
                  {/* <div className="col-sm-12 mt-2">
                  <label className="form-label">Enter OTP</label>
                  <Field type="text" name="otp" className="form-control" placeholder="Enter received OTP" />
                  <ErrorMessage name="otp" component="div" className="text-danger small mt-1" />
                </div> */}
                </div>

                {/* Submit */}
                <div className="reg-form-actions">
                  <p className="reg-next">
                    <Icon icon="mdi:arrow-right-circle-outline" width="20" />
                    <span>Next step: <strong>Personal Information</strong></span>
                  </p>
                  <button
                    type="submit"
                    className="reg-submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Icon icon="line-md:loading-loop" width="18" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Icon icon="mdi:account-plus-outline" width="18" />
                        Register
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

export default Registration;
