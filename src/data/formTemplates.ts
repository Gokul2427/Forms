export interface TemplateField {
  field_type: string;
  label: string;
  description: string;
  is_required: boolean;
  options: string[] | null;
  position: number;
  file_upload_settings?: any;
  page_number?: number;
}

export interface FormTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  fields: TemplateField[];
}

export const formTemplates: FormTemplate[] = [
  {
    id: "exam-registration",
    title: "Exam Registration Form",
    description: "Collect student exam registration details",
    category: "Education",
    icon: "GraduationCap",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "Enter your full name", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email Address", description: "Your email for notifications", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Student ID", description: "Your unique student ID", is_required: true, options: null, position: 2 },
      { field_type: "dropdown", label: "Exam Level", description: "Select exam level", is_required: true, options: ["Beginner", "Intermediate", "Advanced"], position: 3 },
      { field_type: "checkbox", label: "Exam Subjects", description: "Select subjects you want to appear for", is_required: true, options: ["Mathematics", "Science", "English", "History", "Geography"], position: 4 },
      { field_type: "date", label: "Preferred Exam Date", description: "", is_required: true, options: null, position: 5 },
    ]
  },
  {
    id: "event-registration",
    title: "Event Registration Form",
    description: "Register attendees for events and conferences",
    category: "Events",
    icon: "Calendar",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email Address", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone Number", description: "", is_required: true, options: null, position: 2 },
      { field_type: "short_text", label: "Organization", description: "", is_required: false, options: null, position: 3 },
      { field_type: "dropdown", label: "Ticket Type", description: "", is_required: true, options: ["General Admission", "VIP", "Student", "Early Bird"], position: 4 },
      { field_type: "checkbox", label: "Session Preferences", description: "Which sessions are you interested in?", is_required: false, options: ["Keynote Speech", "Workshop A", "Workshop B", "Networking Session"], position: 5 },
      { field_type: "long_text", label: "Dietary Restrictions", description: "Any food allergies or preferences?", is_required: false, options: null, position: 6 },
    ]
  },
  {
    id: "job-application",
    title: "Job Application Form",
    description: "Streamline your hiring process",
    category: "HR",
    icon: "Briefcase",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email Address", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone Number", description: "", is_required: true, options: null, position: 2 },
      { field_type: "dropdown", label: "Position Applied For", description: "", is_required: true, options: ["Software Engineer", "Product Manager", "Designer", "Marketing Manager"], position: 3 },
      { field_type: "number", label: "Years of Experience", description: "", is_required: true, options: null, position: 4 },
      { field_type: "file_upload", label: "Resume/CV", description: "Upload your resume", is_required: true, options: null, position: 5, file_upload_settings: { allowed_types: [".pdf", ".doc", ".docx"], max_size: 5, max_files: 1 } },
      { field_type: "long_text", label: "Cover Letter", description: "Tell us why you're a great fit", is_required: true, options: null, position: 6 },
    ]
  },
  {
    id: "customer-feedback",
    title: "Customer Feedback Form",
    description: "Gather valuable customer insights",
    category: "Feedback",
    icon: "MessageSquare",
    fields: [
      { field_type: "short_text", label: "Name", description: "", is_required: false, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: false, options: null, position: 1 },
      { field_type: "rating", label: "Overall Satisfaction", description: "Rate your experience", is_required: true, options: null, position: 2 },
      { field_type: "multiple_choice", label: "How did you hear about us?", description: "", is_required: false, options: ["Social Media", "Search Engine", "Friend/Family", "Advertisement", "Other"], position: 3 },
      { field_type: "long_text", label: "Comments and Suggestions", description: "Share your thoughts", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "contact-form",
    title: "Contact Form",
    description: "Simple contact form for inquiries",
    category: "General",
    icon: "Mail",
    fields: [
      { field_type: "short_text", label: "Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Subject", description: "", is_required: true, options: null, position: 2 },
      { field_type: "long_text", label: "Message", description: "", is_required: true, options: null, position: 3 },
    ]
  },
  {
    id: "application-form",
    title: "General Application Form",
    description: "A versatile form for various applications",
    category: "General",
    icon: "FileText",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "Enter your full name", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email Address", description: "Your contact email", is_required: true, options: null, position: 1 },
      { field_type: "number", label: "Age", description: "Enter your age", is_required: true, options: null, position: 2 },
      { field_type: "long_text", label: "Address", description: "Enter your full address", is_required: true, options: null, position: 3 },
      { field_type: "dropdown", label: "Gender", description: "Select your gender", is_required: true, options: ["Male", "Female", "Other"], position: 4 },
    ]
  },
  {
    id: "course-feedback-form",
    title: "Course Feedback Form",
    description: "Collect feedback for courses and training sessions",
    category: "Education",
    icon: "Edit",
    fields: [
      { field_type: "short_text", label: "Course Name", description: "Enter the name of the course", is_required: true, options: null, position: 0 },
      { field_type: "short_text", label: "Instructor's Name", description: "Enter the name of the instructor", is_required: true, options: null, position: 1 },
      { field_type: "rating", label: "Overall Satisfaction", description: "Rate your satisfaction with the course", is_required: true, options: null, position: 2 },
      { field_type: "multiple_choice", label: "Course Difficulty", description: "Select the difficulty level of the course", is_required: true, options: ["Easy", "Moderate", "Difficult"], position: 3 },
      { field_type: "long_text", label: "Comments and Suggestions", description: "Provide any additional comments or suggestions", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "website-feedback-form",
    title: "Website Feedback Form",
    description: "Gather feedback about your website's user experience",
    category: "Feedback",
    icon: "Globe",
    fields: [
      { field_type: "short_text", label: "Your Name", description: "Enter your name (optional)", is_required: false, options: null, position: 0 },
      { field_type: "email", label: "Your Email", description: "Enter your email (optional)", is_required: false, options: null, position: 1 },
      { field_type: "rating", label: "Overall Experience", description: "Rate your overall experience on the website", is_required: true, options: null, position: 2 },
      { field_type: "multiple_choice", label: "Purpose of Visit", description: "What was the main purpose of your visit?", is_required: true, options: ["Finding Information", "Making a Purchase", "Contacting Support", "Browsing"], position: 3 },
      { field_type: "long_text", label: "Suggestions for Improvement", description: "How can we improve the website?", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "customer-survey-form",
    title: "Customer Satisfaction Survey",
    description: "Measure customer satisfaction with your products or services",
    category: "Feedback",
    icon: "BarChart",
    fields: [
      { field_type: "short_text", label: "Customer ID", description: "Enter your customer ID (optional)", is_required: false, options: null, position: 0 },
      { field_type: "rating", label: "Product Quality", description: "Rate the quality of our products", is_required: true, options: null, position: 1 },
      { field_type: "rating", label: "Customer Service", description: "Rate the quality of our customer service", is_required: true, options: null, position: 2 },
      { field_type: "rating", label: "Delivery Speed", description: "Rate the speed of our delivery service", is_required: true, options: null, position: 3 },
      { field_type: "long_text", label: "Additional Comments", description: "Provide any additional comments or feedback", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "event-feedback-form",
    title: "Event Feedback Form",
    description: "Collect feedback from attendees of events and conferences",
    category: "Events",
    icon: "Speaker",
    fields: [
      { field_type: "short_text", label: "Your Name", description: "Enter your name (optional)", is_required: false, options: null, position: 0 },
      { field_type: "email", label: "Your Email", description: "Enter your email (optional)", is_required: false, options: null, position: 1 },
      { field_type: "rating", label: "Overall Experience", description: "Rate your overall experience at the event", is_required: true, options: null, position: 2 },
      { field_type: "multiple_choice", label: "Favorite Session", description: "Which session did you enjoy the most?", is_required: true, options: ["Keynote Speech", "Workshop A", "Workshop B", "Networking Session"], position: 3 },
      { field_type: "long_text", label: "Suggestions for Future Events", description: "How can we improve future events?", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "product-review-form",
    title: "Product Review Form",
    description: "Gather reviews and ratings for your products",
    category: "E-commerce",
    icon: "Star",
    fields: [
      { field_type: "short_text", label: "Your Name", description: "Enter your name (optional)", is_required: false, options: null, position: 0 },
      { field_type: "email", label: "Your Email", description: "Enter your email (optional)", is_required: false, options: null, position: 1 },
      { field_type: "short_text", label: "Product Name", description: "Enter the name of the product", is_required: true, options: null, position: 2 },
      { field_type: "rating", label: "Overall Rating", description: "Rate your overall satisfaction with the product", is_required: true, options: null, position: 3 },
      { field_type: "long_text", label: "Detailed Review", description: "Provide a detailed review of the product", is_required: true, options: null, position: 4 },
      { field_type: "file_upload", label: "Product Photos", description: "Upload photos of the product (optional)", is_required: false, options: null, position: 5, file_upload_settings: { allowed_types: [".jpg", ".png"], max_size: 5, max_files: 3 } },
    ]
  },
  {
    id: "service-feedback-form",
    title: "Service Feedback Form",
    description: "Collect feedback on the services you provide",
    category: "Support",
    icon: "ThumbsUp",
    fields: [
      { field_type: "short_text", label: "Your Name", description: "Enter your name (optional)", is_required: false, options: null, position: 0 },
      { field_type: "email", label: "Your Email", description: "Enter your email (optional)", is_required: false, options: null, position: 1 },
      { field_type: "dropdown", label: "Service Type", description: "Select the type of service you received", is_required: true, options: ["Consultation", "Repair", "Installation", "Maintenance"], position: 2 },
      { field_type: "rating", label: "Overall Satisfaction", description: "Rate your overall satisfaction with the service", is_required: true, options: null, position: 3 },
      { field_type: "long_text", label: "Comments and Suggestions", description: "Provide any additional comments or suggestions", is_required: false, options: null, position: 4 },
    ]
  },
  {
    id: "survey-template",
    title: "Customer Survey",
    description: "Comprehensive customer satisfaction survey",
    category: "Feedback",
    icon: "ClipboardList",
    fields: [
      { field_type: "short_text", label: "Name (Optional)", description: "", is_required: false, options: null, position: 0 },
      { field_type: "rating", label: "Product Quality", description: "", is_required: true, options: null, position: 1 },
      { field_type: "rating", label: "Customer Service", description: "", is_required: true, options: null, position: 2 },
      { field_type: "rating", label: "Value for Money", description: "", is_required: true, options: null, position: 3 },
      { field_type: "multiple_choice", label: "Would you recommend us?", description: "", is_required: true, options: ["Definitely Yes", "Probably Yes", "Not Sure", "Probably No", "Definitely No"], position: 4 },
      { field_type: "long_text", label: "Additional Comments", description: "", is_required: false, options: null, position: 5 },
    ]
  },
  {
    id: "training-registration",
    title: "Training Registration",
    description: "Register participants for training programs",
    category: "Education",
    icon: "BookOpen",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Company/Organization", description: "", is_required: false, options: null, position: 2 },
      { field_type: "dropdown", label: "Training Course", description: "", is_required: true, options: ["Leadership Skills", "Technical Training", "Soft Skills", "Project Management"], position: 3 },
      { field_type: "dropdown", label: "Experience Level", description: "", is_required: true, options: ["Beginner", "Intermediate", "Advanced"], position: 4 },
      { field_type: "long_text", label: "Learning Objectives", description: "What do you hope to achieve?", is_required: false, options: null, position: 5 },
    ]
  },
  {
    id: "volunteer-signup",
    title: "Volunteer Sign-up Form",
    description: "Recruit and manage volunteers",
    category: "Events",
    icon: "Heart",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone", description: "", is_required: true, options: null, position: 2 },
      { field_type: "checkbox", label: "Available Days", description: "", is_required: true, options: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], position: 3 },
      { field_type: "checkbox", label: "Areas of Interest", description: "", is_required: true, options: ["Event Setup", "Guest Registration", "Food Service", "Cleanup", "Photography"], position: 4 },
      { field_type: "long_text", label: "Previous Volunteer Experience", description: "", is_required: false, options: null, position: 5 },
    ]
  },
  {
    id: "membership-application",
    title: "Membership Application",
    description: "Process membership applications",
    category: "General",
    icon: "Users",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone Number", description: "", is_required: true, options: null, position: 2 },
      { field_type: "date", label: "Date of Birth", description: "", is_required: true, options: null, position: 3 },
      { field_type: "dropdown", label: "Membership Type", description: "", is_required: true, options: ["Individual", "Family", "Corporate", "Student"], position: 4 },
      { field_type: "long_text", label: "Why do you want to join?", description: "", is_required: true, options: null, position: 5 },
    ]
  },
  {
    id: "service-request",
    title: "Service Request Form",
    description: "Handle customer service requests",
    category: "Support",
    icon: "Wrench",
    fields: [
      { field_type: "short_text", label: "Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "dropdown", label: "Service Type", description: "", is_required: true, options: ["Repair", "Installation", "Maintenance", "Consultation"], position: 2 },
      { field_type: "dropdown", label: "Priority", description: "", is_required: true, options: ["Low", "Medium", "High", "Urgent"], position: 3 },
      { field_type: "long_text", label: "Issue Description", description: "", is_required: true, options: null, position: 4 },
      { field_type: "file_upload", label: "Attachments", description: "Upload relevant photos or documents", is_required: false, options: null, position: 5, file_upload_settings: { allowed_types: [".jpg", ".png", ".pdf"], max_size: 10, max_files: 3 } },
    ]
  },
  {
    id: "booking-form",
    title: "Booking/Reservation Form",
    description: "Accept bookings and reservations",
    category: "Booking",
    icon: "Calendar",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone", description: "", is_required: true, options: null, position: 2 },
      { field_type: "date", label: "Booking Date", description: "", is_required: true, options: null, position: 3 },
      { field_type: "dropdown", label: "Time Slot", description: "", is_required: true, options: ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM", "6:00 PM"], position: 4 },
      { field_type: "number", label: "Number of People", description: "", is_required: true, options: null, position: 5 },
      { field_type: "long_text", label: "Special Requests", description: "", is_required: false, options: null, position: 6 },
    ]
  },
  {
    id: "scholarship-application",
    title: "Scholarship Application",
    description: "Collect scholarship applications from students",
    category: "Education",
    icon: "Award",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "date", label: "Date of Birth", description: "", is_required: true, options: null, position: 2 },
      { field_type: "short_text", label: "Current School/University", description: "", is_required: true, options: null, position: 3 },
      { field_type: "dropdown", label: "Current Grade/Year", description: "", is_required: true, options: ["Grade 9", "Grade 10", "Grade 11", "Grade 12", "Undergraduate Year 1", "Undergraduate Year 2", "Undergraduate Year 3", "Undergraduate Year 4"], position: 4 },
      { field_type: "number", label: "GPA/Percentage", description: "", is_required: true, options: null, position: 5 },
      { field_type: "long_text", label: "Why do you deserve this scholarship?", description: "", is_required: true, options: null, position: 6 },
      { field_type: "file_upload", label: "Academic Transcripts", description: "", is_required: true, options: null, position: 7, file_upload_settings: { allowed_types: [".pdf"], max_size: 5, max_files: 2 } },
    ]
  },
  {
    id: "product-order",
    title: "Product Order Form",
    description: "Accept product orders from customers",
    category: "E-commerce",
    icon: "ShoppingCart",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Phone Number", description: "", is_required: true, options: null, position: 2 },
      { field_type: "dropdown", label: "Product", description: "", is_required: true, options: ["Product A", "Product B", "Product C", "Product D"], position: 3 },
      { field_type: "number", label: "Quantity", description: "", is_required: true, options: null, position: 4 },
      { field_type: "long_text", label: "Shipping Address", description: "", is_required: true, options: null, position: 5 },
      { field_type: "long_text", label: "Additional Notes", description: "", is_required: false, options: null, position: 6 },
    ]
  },
  {
    id: "workshop-registration",
    title: "Workshop Registration",
    description: "Register participants for workshops",
    category: "Education",
    icon: "Users",
    fields: [
      { field_type: "short_text", label: "Full Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "dropdown", label: "Workshop Session", description: "", is_required: true, options: ["Morning Session", "Afternoon Session", "Evening Session"], position: 2 },
      { field_type: "checkbox", label: "Topics of Interest", description: "", is_required: true, options: ["Introduction to Topic", "Advanced Techniques", "Hands-on Practice", "Q&A Session"], position: 3 },
      { field_type: "dropdown", label: "Experience Level", description: "", is_required: true, options: ["Beginner", "Intermediate", "Expert"], position: 4 },
      { field_type: "long_text", label: "What do you hope to learn?", description: "", is_required: false, options: null, position: 5 },
    ]
  },
  {
    id: "complaint-form",
    title: "Complaint/Issue Form",
    description: "Track and manage customer complaints",
    category: "Support",
    icon: "AlertCircle",
    fields: [
      { field_type: "short_text", label: "Your Name", description: "", is_required: true, options: null, position: 0 },
      { field_type: "email", label: "Email", description: "", is_required: true, options: null, position: 1 },
      { field_type: "short_text", label: "Order/Reference Number", description: "", is_required: false, options: null, position: 2 },
      { field_type: "dropdown", label: "Issue Category", description: "", is_required: true, options: ["Product Quality", "Delivery", "Customer Service", "Billing", "Other"], position: 3 },
      { field_type: "rating", label: "Severity", description: "Rate the severity of the issue", is_required: true, options: null, position: 4 },
      { field_type: "long_text", label: "Describe the Issue", description: "", is_required: true, options: null, position: 5 },
      { field_type: "file_upload", label: "Supporting Documents/Photos", description: "", is_required: false, options: null, position: 6, file_upload_settings: { allowed_types: [".jpg", ".png", ".pdf"], max_size: 10, max_files: 5 } },
    ]
  },
];

export const categories: string[] = Array.from(new Set(formTemplates.map(t => t.category)));
