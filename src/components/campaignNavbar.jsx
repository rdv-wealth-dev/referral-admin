import React, { useContext, useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";

// Images
import Logo from "../assets/images/Dashboard-img/logo.svg";
import User from "../assets/images/Navbar-img/User-60.svg";

// React Icons
import { GoBell, GoPlus } from "react-icons/go";
import { IoColorPalette, IoSettingsOutline } from "react-icons/io5";
import { PiPencilSimple, PiUploadSimpleBold } from "react-icons/pi";
import { BiSolidCheckShield } from "react-icons/bi";
import { HiOutlineLogout } from "react-icons/hi";
import { FaLanguage } from "react-icons/fa";
import { useForm } from "react-hook-form";

// Components
import Button from "./button";
import { toastError, toastSuccess } from "../utils/toster";
import { postData } from "../services/api";
import { UserContext } from "../utils/UseContext/useContext";

/**
 * CampaignNavbar Component
 * Handles navigation, user profile editing, and campaign management
 */
const CampaignNavbar = () => {
  // ============================================
  // HOOKS & FORM SETUP
  // ============================================
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const navigate = useNavigate();
  const location = useLocation();

  // Get data from session storage
  const campaignName = sessionStorage.getItem("campaignName");
  const GetAdminUid = sessionStorage.getItem("Auth");
  const ProgramId = sessionStorage.getItem("Prgid");

  // Get context values
  const { logo, setLogo, setContextToEditForm, setAuthLocal } =
    useContext(UserContext);

  // ============================================
  // STATE MANAGEMENT
  // ============================================
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState({
    newPassword: "",
    rePassword: "",
  });

  // Check if current page is dashboard or campaign form
  const isDashboardActive = location.pathname === "/dashboard";
  const isCreateCampaignActive = location.pathname === "/campaignform";

  // ============================================
  // LIFECYCLE EFFECTS
  // ============================================

  /**
   * Load logo from localStorage on component mount
   */
  useEffect(() => {
    const storedLogo = localStorage.getItem("logo");
    if (storedLogo) {
      setLogo(storedLogo);
    }
  }, [setLogo]);

  /**
   * Fetch admin profile data on component mount
   */
  useEffect(() => {
    HandleDashBoardAPI();
  }, []);

  // ============================================
  // API FUNCTIONS
  // ============================================

  /**
   * Fetch dashboard and profile data
   * Populates form fields with existing admin data
   */
  const HandleDashBoardAPI = async () => {
    try {
      // Get authentication details
      const getAuth = await postData("/admin/auths", {
        admin_uid: GetAdminUid,
      });

      // Prepare payload for dashboard API
      const payload = {
        admin_uid: GetAdminUid,
        mode: getAuth?.mode,
        log_alt: getAuth?.log_alt,
        program_id: ProgramId,
      };

      // Fetch dashboard data
      const responseState = await postData("/admin/dashboard", payload);

      if (responseState) {
        setProfileData(responseState);

        // Prefill form fields with existing data
        setValue("name", responseState?.admin_data?.username || "");
        setValue("email", responseState?.admin_data?.email || "");
        setValue("mobile", responseState?.admin_data?.mobile_number || "");

        return responseState;
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toastError("Failed to load profile data");
    }
  };

  /**
   * Handle profile update form submission
   * Updates admin profile including name, email, mobile, and profile picture
   */
  const onSubmit = async (data) => {
    setLoading(true);

    try {
      // Handle profile picture upload
      const file = data?.file?.[0];
      let image = null;

      if (file) {
        // Convert image to base64
        const reader = new FileReader();
        reader.onloadend = () => {
          image = reader.result;
        };
        reader.readAsDataURL(file);

        // Wait for FileReader to complete
        await new Promise((resolve) => {
          reader.onload = resolve;
        });
        image = reader.result;
      }

      // Get authentication details
      const getAuth = await postData("/admin/auths", {
        admin_uid: GetAdminUid,
      });

      // Prepare payload for profile update
      const payload = {
        admin_uid: GetAdminUid,
        mode: getAuth?.mode,
        log_alt: getAuth?.log_alt,
        username: data?.name,
        email: data?.email,
        mobile_number: data?.mobile,
        image: image,
        password: data?.currentPassword,
        new_password: data?.newPassword,
      };

      // Send profile update request
      const response = await postData("/admin/edit-profile", payload);
      console.log('response: ', response);

      if (response?.success) {
        toastSuccess(response?.message || "Profile updated successfully");
        
        // Refresh dashboard data to show updated information
        await HandleDashBoardAPI();
        
        // Close the offcanvas panel
        const offcanvasElement = document.getElementById("profileEditPanel");
        const bsOffcanvas = window.bootstrap.Offcanvas.getInstance(offcanvasElement);
        if (bsOffcanvas) {
          bsOffcanvas.hide();
        }
      } else {
        toastError(response?.message || "Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toastError(error?.message || "An error occurred while updating profile");
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // EVENT HANDLERS
  // ============================================

  /**
   * Handle password input changes
   */
  const handlePasswordChange = (e) => {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  };

  /**
   * Handle user logout
   * Clears session storage and redirects to login page
   */
  const HandleLogout = () => {
    sessionStorage.removeItem("Auth");
    sessionStorage.removeItem("campaignName");
    sessionStorage.removeItem("Prgid");
    setAuthLocal("");
    navigate("/");
  };

  /**
   * Handle Edit Campaign button click
   * Fetches campaign data and navigates to campaign form
   */
  const handleEditCampaign = async () => {
    try {
      // Get authentication details
      const getAuth = await postData("/admin/auths", {
        admin_uid: GetAdminUid,
      });

      const payload = {
        admin_uid: GetAdminUid,
        mode: getAuth?.mode,
        log_alt: getAuth?.log_alt,
      };

      // Fetch campaign data for editing
      const response = await postData(`/admin/edit/${GetAdminUid}`, payload);

      console.log("Logo",response)
      if (response?.program_details?.length > 0) {
        // Store campaign data in localStorage for edit form
        localStorage.setItem(
          "editProgramData",
          JSON.stringify(response.program_details[0])
        );
        
        // Set edit mode context
        setContextToEditForm(true);
        
        // Navigate to campaign form
        navigate("/campaignform");
      } else {
        toastError("No campaign data found");
      }
    } catch (error) {
      console.error("Error fetching campaign data:", error);
      toastError("Failed to load campaign data");
    }
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <>
      {/* Main Navigation Bar */}
      <Navbar
        collapseOnSelect
        expand="lg"
        sticky="top"
        className="bg-light pt-4 box-shadow"
      >
        <Container>
          <Navbar.Toggle aria-controls="responsive-navbar-nav" />
          <Navbar.Collapse
            id="responsive-navbar-nav"
            className="justify-content-between mt-60"
          >
            {/* Logo Section */}
            {isDashboardActive ? (
              <Navbar.Brand href="/dashboard" className="width-26">
                {Logo && Logo !== "undefined" ? (
                  <img src={Logo} alt="Logo" className="logo" />
                ) : (
                  // Fallback: Show campaign initials if no logo
                  <div className="nav-user-text mb-0 text-white font-20 montserrat-semibold text-uppercase bg-border-gray-color rounded-circle d-flex align-items-center justify-content-center shadow">
                    <span className="font-20">
                      {campaignName?.slice(0, 2) || "CAM"}
                    </span>
                  </div>
                )}
              </Navbar.Brand>
            ) : (
              <Navbar.Brand href="/dashboard" className="width-26">
                <img src={Logo} alt="Logo" className="logo" />
              </Navbar.Brand>
            )}

            {/* Navigation Links */}
            <Nav className="d-flex flex-wrap align-items-center justify-content-center gap-3 flex-row mt-3 mt-lg-0 ms-auto">
              {/* Dashboard Button (shown when not on dashboard) */}
              {!isDashboardActive && (
                <NavLink to="/dashboard">
                  <Button
                    btn_title="Dashboard"
                    btn_class={`px-5 ${
                      isDashboardActive
                        ? "bg-blue-color text-white border-0"
                        : "bg-transparent border-blue text-blue-color"
                    }`}
                  />
                </NavLink>
              )}

              {/* Edit Campaign Button (shown only on dashboard) */}
              {isDashboardActive && (
                <button
                  onClick={handleEditCampaign}
                  className="nav-link text-blue-color bg-transparent border-blue mt-lg-0 mt-2 rounded-pill py-2 d-flex align-items-center justify-content-center font-14 montserrat-semibold me-3 px-5"
                >
                  <span>Edit Campaign</span>
                </button>
              )}

              {/* User Profile Dropdown */}
              <div className="dropdown">
                <button
                  className="btn nav-link border-0 bg-transparent p-0"
                  id="userDropdown"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <img
                    src={profileData?.admin_data?.profile_picture || User}
                    alt="User"
                    className="user-icon"
                  />
                </button>

                {/* Dropdown Menu */}
                <ul
                  className="dropdown-menu dropdown-menu-end border-0 border-radius-16 custom-dropdown-width p-0"
                  aria-labelledby="userDropdown"
                >
                  {/* Profile Header */}
                  <li className="profile-header px-3 py-2">
                    <div className="d-flex align-items-center justify-content-between">
                      <img
                        src={profileData?.admin_data?.profile_picture || User}
                        alt="avatar"
                        className="rounded-circle user-icon"
                        width="40"
                      />
                      {/* Edit Profile Button */}
                      <button
                        className="ms-3 schedule-right-side p-2 border-0 rounded-3 d-flex align-items-center"
                        data-bs-toggle="offcanvas"
                        data-bs-target="#profileEditPanel"
                      >
                        <PiPencilSimple className="font-20 text-blue-color" />
                      </button>
                    </div>
                    <h6 className="mb-0 text-blue-color font-20 montserrat-medium text-uppercase">
                      {profileData?.admin_data?.username || "Admin"}
                    </h6>
                  </li>

                  {/* Language Option (Disabled) */}
                  <li className="border-bottom pt-3 px-3 pe-none">
                    <button className="dropdown-item d-flex align-items-center gap-2 py-3">
                      <FaLanguage className="font-20 text-border-gray-color" />
                      <span className="text-border-gray-color font-16 montserrat-medium">
                        Languages
                      </span>
                    </button>
                  </li>

                  {/* Themes Option (Disabled) */}
                  <li className="border-bottom px-3 pe-none">
                    <button className="dropdown-item d-flex align-items-center gap-2 py-3">
                      <IoColorPalette className="font-20 text-border-gray-color" />
                      <span className="text-border-gray-color font-16 montserrat-medium">
                        Themes
                      </span>
                    </button>
                  </li>

                  {/* Security Option (Disabled) */}
                  <li className="border-bottom px-3 pe-none">
                    <button className="dropdown-item d-flex align-items-center gap-2 py-3">
                      <BiSolidCheckShield className="font-20 text-border-gray-color" />
                      <span className="text-border-gray-color font-16 montserrat-medium">
                        Security
                      </span>
                    </button>
                  </li>

                  {/* Logout Option */}
                  <li className="border-bottom px-3">
                    <button
                      className="dropdown-item d-flex align-items-center gap-2 py-3"
                      onClick={HandleLogout}
                    >
                      <HiOutlineLogout className="font-20 text-border-gray-color" />
                      <span className="text-blue-color font-16 montserrat-medium">
                        Logout
                      </span>
                    </button>
                  </li>
                </ul>
              </div>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* ============================================ */}
      {/* EDIT PROFILE SIDE PANEL (Offcanvas) */}
      {/* ============================================ */}
      <div
        className="offcanvas px-3 offcanvas-end bg-light-white-3-color right-sidepanel"
        tabIndex="-1"
        id="profileEditPanel"
        aria-labelledby="profileEditPanelLabel"
      >
        {/* Panel Header */}
        <div className="offcanvas-header">
          <p
            className="offcanvas-title font-20 montserrat-semibold text-blue-color mb-0"
            id="profileEditPanelLabel"
          >
            Edit Admin Profile
          </p>
          <button
            type="button"
            className="btn-close text-reset"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          ></button>
        </div>

        {/* Panel Description */}
        <p className="font-14 montserrat-regular sidepanel-gray-text lh-1 px-3">
          Make changes to the admin's name, contact info, or other profile
          details.
        </p>

        {/* Panel Body with Edit Form */}
        <div className="offcanvas-body">
          <form onSubmit={handleSubmit(onSubmit)} className="row">
            {/* Name Field */}
            <div className="mb-3 col-lg-12">
              <label className="form-label text-blue-color font-12 montserrat-semibold">
                Name
              </label>
              <input
                type="text"
                className="form-control login-input font-14 montserrat-medium text-blue-color border-0"
                placeholder="Enter name"
                {...register("name", {
                  required: "Name is required",
                })}
              />
              {errors.name && (
                <small className="text-danger">{errors.name.message}</small>
              )}
            </div>

            {/* Mobile Number Field */}
            <div className="mb-3 col-lg-12">
              <label className="form-label text-blue-color font-12 montserrat-semibold">
                Mobile Number
              </label>
              <input
                type="tel"
                className="form-control login-input font-14 montserrat-medium text-blue-color border-0"
                placeholder="Enter Mobile No."
                {...register("mobile", {
                  required: "Mobile number is required",
                  validate: {
                    onlyDigits: (v) => /^\d+$/.test(v) || "Only digits allowed",
                    tenDigits: (v) =>
                      v.length === 10 || "Must be exactly 10 digits",
                  },
                })}
                onInput={(e) => {
                  // Allow only digits and limit to 10 characters
                  e.target.value = e.target.value
                    .replace(/\D/g, "")
                    .slice(0, 10);
                }}
              />
              {errors.mobile && (
                <small className="text-danger">{errors.mobile.message}</small>
              )}
            </div>

            {/* Email Field */}
            <div className="mb-3 col-lg-12">
              <label className="form-label text-blue-color font-12 montserrat-semibold">
                Email
              </label>
              <input
                type="email"
                className="form-control login-input font-14 montserrat-medium text-blue-color border-0"
                placeholder="Enter Email"
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Invalid email address",
                  },
                })}
              />
              {errors.email && (
                <small className="text-danger">{errors.email.message}</small>
              )}
            </div>

            {/* Profile Picture Upload */}
            <div className="mb-4 col-lg-12">
              <label className="form-label text-blue-color font-12 montserrat-semibold">
                Upload Picture
              </label>
              <label className="upload-box d-flex text-center login-input px-4 py-5 rounded-3 text-blue-color font-12 width-40 justify-content-center flex-column montserrat-medium">
                <div className="upload-icon mx-auto text-center">
                  <PiUploadSimpleBold className="font-16" />
                </div>
                Upload
                <input
                  type="file"
                  id="formFile"
                  accept="image/*"
                  {...register("file")}
                />
              </label>
            </div>

            {/* Submit Button */}
            <Button
              btn_class={`text-white px-5 bg-blue-color w-100 border-0 ${
                loading ? "opacity-50" : ""
              }`}
              btn_title={loading ? "Saving..." : "Save Changes"}
              disabled={loading}
            />
          </form>
        </div>
      </div>
    </>
  );
};

export default CampaignNavbar;