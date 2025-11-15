"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDropzone } from "react-dropzone";
import { User, Home, GraduationCap, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import {
  newApplicationSchema,
  type NewApplicationFormData,
} from "@/lib/validations";
import { toast } from "sonner";
import { UserSidebar } from "@/components/user-sidebar";
import { FileUploadZone } from "@/components/application/file-upload-zone";

interface COGDetails {
  school: string;
  schoolYear: string;
  semester: string;
  course: string;
  name: string;
  gwa: string;
  totalUnits: string;
}

interface CORDetails {
  school: string;
  schoolYear: string;
  semester: string;
  course: string;
  name: string;
  totalUnits: string;
}

export default function TestApplicationPage() {
  const [certificateOfGrades, setCertificateOfGrades] = useState<File | null>(
    null
  );
  const [certificateOfRegistration, setCertificateOfRegistration] =
    useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // COG Details
  const [cogDetails, setCogDetails] = useState<COGDetails>({
    school: "",
    schoolYear: "",
    semester: "",
    course: "",
    name: "",
    gwa: "",
    totalUnits: "",
  });

  // COR Details
  const [corDetails, setCorDetails] = useState<CORDetails>({
    school: "",
    schoolYear: "",
    semester: "",
    course: "",
    name: "",
    totalUnits: "",
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<NewApplicationFormData>({
    resolver: zodResolver(newApplicationSchema),
    defaultValues: {
      province: "Bulacan",
      citizenship: "Filipino",
    },
  });

  // COG file dropzone
  const {
    getRootProps: getCogRootProps,
    getInputProps: getCogInputProps,
    isDragActive: isCogDragActive,
  } = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxFiles: 1,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setCertificateOfGrades(acceptedFiles[0]);
        toast.success("Certificate of Grades uploaded");
      }
    },
  });

  // COR file dropzone
  const {
    getRootProps: getCorRootProps,
    getInputProps: getCorInputProps,
    isDragActive: isCorDragActive,
  } = useDropzone({
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    maxFiles: 1,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setCertificateOfRegistration(acceptedFiles[0]);
        toast.success("Certificate of Registration uploaded");
      }
    },
  });

  const onSubmit = async (data: NewApplicationFormData) => {
    try {
      setIsSubmitting(true);

      // Validate files
      if (!certificateOfGrades) {
        toast.error("Please upload Certificate of Grades");
        setIsSubmitting(false);
        return;
      }

      if (!certificateOfRegistration) {
        toast.error("Please upload Certificate of Registration");
        setIsSubmitting(false);
        return;
      }

      // Validate COG details
      if (
        !cogDetails.school ||
        !cogDetails.schoolYear ||
        !cogDetails.semester ||
        !cogDetails.course ||
        !cogDetails.name ||
        !cogDetails.gwa ||
        !cogDetails.totalUnits
      ) {
        toast.error("Please fill in all COG details");
        setIsSubmitting(false);
        return;
      }

      // Validate COR details
      if (
        !corDetails.school ||
        !corDetails.schoolYear ||
        !corDetails.semester ||
        !corDetails.course ||
        !corDetails.name ||
        !corDetails.totalUnits
      ) {
        toast.error("Please fill in all COR details");
        setIsSubmitting(false);
        return;
      }

      // Convert files to base64 with error handling
      let cogFileBase64: string;
      let corFileBase64: string;

      try {
        cogFileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (reader.result && typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("Failed to read COG file"));
            }
          };
          reader.onerror = () => reject(new Error("Error reading COG file"));
          reader.readAsDataURL(certificateOfGrades);
        });
      } catch (error) {
        toast.error("Failed to process Certificate of Grades file");
        setIsSubmitting(false);
        return;
      }

      try {
        corFileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (reader.result && typeof reader.result === "string") {
              resolve(reader.result);
            } else {
              reject(new Error("Failed to read COR file"));
            }
          };
          reader.onerror = () => reject(new Error("Error reading COR file"));
          reader.readAsDataURL(certificateOfRegistration);
        });
      } catch (error) {
        toast.error("Failed to process Certificate of Registration file");
        setIsSubmitting(false);
        return;
      }

      // Submit to API endpoint that pushes data to Supabase
      const response = await fetch("/api/applications/test-submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formData: {
            lastName: data.lastName,
            firstName: data.firstName,
            middleName: data.middleName || null,
            dateOfBirth: data.dateOfBirth,
            placeOfBirth: data.placeOfBirth,
            age: data.age,
            sex: data.sex,
            houseNumber: data.houseNumber,
            purok: data.purok,
            barangay: data.barangay,
            municipality: data.municipality,
            province: data.province,
            citizenship: data.citizenship,
            contactNumber: data.contactNumber,
            religion: data.religion,
            course: data.course,
            yearLevel: data.yearLevel,
          },
          cogDetails: {
            school: cogDetails.school.trim(),
            schoolYear: cogDetails.schoolYear.trim(),
            semester: cogDetails.semester.trim(),
            course: cogDetails.course.trim(),
            name: cogDetails.name.trim(),
            gwa: cogDetails.gwa.trim(),
            totalUnits: cogDetails.totalUnits.trim(),
          },
          corDetails: {
            school: corDetails.school.trim(),
            schoolYear: corDetails.schoolYear.trim(),
            semester: corDetails.semester.trim(),
            course: corDetails.course.trim(),
            name: corDetails.name.trim(),
            totalUnits: corDetails.totalUnits.trim(),
          },
          cogFile: cogFileBase64,
          corFile: corFileBase64,
          cogFileName: certificateOfGrades.name,
          corFileName: certificateOfRegistration.name,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Failed to submit application to database"
        );
      }

      // Success - data has been pushed to Supabase
      toast.success(
        "Test application submitted successfully! Data saved to database."
      );
      console.log("Application ID:", result.applicationId);
      console.log("Data successfully pushed to Supabase");

      // Reset form after successful submission
      setTimeout(() => {
        setCertificateOfGrades(null);
        setCertificateOfRegistration(null);
        setCogDetails({
          school: "",
          schoolYear: "",
          semester: "",
          course: "",
          name: "",
          gwa: "",
          totalUnits: "",
        });
        setCorDetails({
          school: "",
          schoolYear: "",
          semester: "",
          course: "",
          name: "",
          totalUnits: "",
        });
        // Reset form fields
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error("Error submitting test application:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to submit application";
      toast.error(`Error: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const sex = watch("sex");
  const yearLevel = watch("yearLevel");

  return (
    <div className="flex min-h-screen bg-gray-50">
      <UserSidebar />
      <div className="flex-1 p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900">
              Test Application
            </h1>
            <p className="text-gray-600 mt-2">
              Fill in your personal information and upload required documents
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Personal Information Part 1 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2 text-orange-500" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Enter your basic personal details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        {...register("lastName")}
                        placeholder="Enter your last name"
                      />
                      {errors.lastName && (
                        <p className="text-sm text-red-500">
                          {errors.lastName.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        {...register("firstName")}
                        placeholder="Enter your first name"
                      />
                      {errors.firstName && (
                        <p className="text-sm text-red-500">
                          {errors.firstName.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="middleName">Middle Name</Label>
                      <Input
                        id="middleName"
                        {...register("middleName")}
                        placeholder="Enter your middle name (optional)"
                      />
                      {errors.middleName && (
                        <p className="text-sm text-red-500">
                          {errors.middleName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        {...register("dateOfBirth")}
                      />
                      {errors.dateOfBirth && (
                        <p className="text-sm text-red-500">
                          {errors.dateOfBirth.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="placeOfBirth">Place of Birth *</Label>
                      <Input
                        id="placeOfBirth"
                        {...register("placeOfBirth")}
                        placeholder="Enter place of birth"
                      />
                      {errors.placeOfBirth && (
                        <p className="text-sm text-red-500">
                          {errors.placeOfBirth.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="age">Age *</Label>
                      <Input
                        id="age"
                        type="number"
                        {...register("age")}
                        placeholder="Enter your age"
                      />
                      {errors.age && (
                        <p className="text-sm text-red-500">
                          {errors.age.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="sex">Sex *</Label>
                      <Select
                        value={sex}
                        onValueChange={(value) =>
                          setValue("sex", value as "male" | "female")
                        }
                      >
                        <SelectTrigger id="sex">
                          <SelectValue placeholder="Select sex" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.sex && (
                        <p className="text-sm text-red-500">
                          {errors.sex.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address & Academic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Home className="w-5 h-5 mr-2 text-orange-500" />
                  Address & Academic Information
                </CardTitle>
                <CardDescription>
                  Enter your residential address and academic details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center">
                      <Home className="w-4 h-4 mr-2" />
                      Residential Address
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="houseNumber">House Number *</Label>
                        <Input
                          id="houseNumber"
                          {...register("houseNumber")}
                          placeholder="Enter house number"
                        />
                        {errors.houseNumber && (
                          <p className="text-sm text-red-500">
                            {errors.houseNumber.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="purok">Purok *</Label>
                        <Input
                          id="purok"
                          {...register("purok")}
                          placeholder="Enter purok"
                        />
                        {errors.purok && (
                          <p className="text-sm text-red-500">
                            {errors.purok.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="barangay">Barangay *</Label>
                        <Input
                          id="barangay"
                          {...register("barangay")}
                          placeholder="Enter barangay"
                        />
                        {errors.barangay && (
                          <p className="text-sm text-red-500">
                            {errors.barangay.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="municipality">Municipality *</Label>
                        <Input
                          id="municipality"
                          {...register("municipality")}
                          placeholder="Enter municipality"
                        />
                        {errors.municipality && (
                          <p className="text-sm text-red-500">
                            {errors.municipality.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="province">Province *</Label>
                        <Input
                          id="province"
                          {...register("province")}
                          placeholder="Enter province"
                        />
                        {errors.province && (
                          <p className="text-sm text-red-500">
                            {errors.province.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="citizenship">Citizenship *</Label>
                        <Input
                          id="citizenship"
                          {...register("citizenship")}
                          placeholder="Enter citizenship"
                        />
                        {errors.citizenship && (
                          <p className="text-sm text-red-500">
                            {errors.citizenship.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center">
                      <GraduationCap className="w-4 h-4 mr-2" />
                      Academic Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="contactNumber">Contact Number *</Label>
                        <Input
                          id="contactNumber"
                          {...register("contactNumber")}
                          placeholder="Enter contact number"
                        />
                        {errors.contactNumber && (
                          <p className="text-sm text-red-500">
                            {errors.contactNumber.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="religion">Religion *</Label>
                        <Input
                          id="religion"
                          {...register("religion")}
                          placeholder="Enter religion"
                        />
                        {errors.religion && (
                          <p className="text-sm text-red-500">
                            {errors.religion.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="course">Course/Strand *</Label>
                        <Input
                          id="course"
                          {...register("course")}
                          placeholder="Enter course or strand"
                        />
                        {errors.course && (
                          <p className="text-sm text-red-500">
                            {errors.course.message}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="yearLevel">Year Level *</Label>
                        <Select
                          value={yearLevel}
                          onValueChange={(value) =>
                            setValue(
                              "yearLevel",
                              value as "G11" | "G12" | "1" | "2" | "3" | "4"
                            )
                          }
                        >
                          <SelectTrigger id="yearLevel">
                            <SelectValue placeholder="Select year level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="G11">Grade 11</SelectItem>
                            <SelectItem value="G12">Grade 12</SelectItem>
                            <SelectItem value="1">1st Year</SelectItem>
                            <SelectItem value="2">2nd Year</SelectItem>
                            <SelectItem value="3">3rd Year</SelectItem>
                            <SelectItem value="4">4th Year</SelectItem>
                          </SelectContent>
                        </Select>
                        {errors.yearLevel && (
                          <p className="text-sm text-red-500">
                            {errors.yearLevel.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Certificate of Grades */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-orange-500" />
                  Certificate of Grades (COG)
                </CardTitle>
                <CardDescription>
                  Upload and enter details for your Certificate of Grades
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* COG File Upload */}
                  <div className="space-y-2">
                    <Label>Upload Certificate of Grades *</Label>
                    <FileUploadZone
                      uploadedFile={certificateOfGrades}
                      isDragActive={isCogDragActive}
                      getRootProps={getCogRootProps}
                      getInputProps={getCogInputProps}
                      label=""
                      onRemove={() => {
                        setCertificateOfGrades(null);
                        toast.info("Certificate of Grades removed");
                      }}
                    />
                    {certificateOfGrades && (
                      <div className="flex items-center text-sm text-green-600">
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        {certificateOfGrades.name} (
                        {(certificateOfGrades.size / 1024 / 1024).toFixed(2)}{" "}
                        MB)
                      </div>
                    )}
                  </div>

                  {/* COG Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">COG Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="cog-school">School *</Label>
                        <Input
                          id="cog-school"
                          value={cogDetails.school}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              school: e.target.value,
                            })
                          }
                          placeholder="Enter school name"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-schoolYear">School Year *</Label>
                        <Input
                          id="cog-schoolYear"
                          value={cogDetails.schoolYear}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              schoolYear: e.target.value,
                            })
                          }
                          placeholder="e.g., 2024-2025"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-semester">Semester *</Label>
                        <Input
                          id="cog-semester"
                          value={cogDetails.semester}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              semester: e.target.value,
                            })
                          }
                          placeholder="e.g., 1st Semester, 2nd Semester"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-course">Course *</Label>
                        <Input
                          id="cog-course"
                          value={cogDetails.course}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              course: e.target.value,
                            })
                          }
                          placeholder="Enter course"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-name">Name *</Label>
                        <Input
                          id="cog-name"
                          value={cogDetails.name}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              name: e.target.value,
                            })
                          }
                          placeholder="Enter name on certificate"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-gwa">
                          GWA (General Weighted Average) *
                        </Label>
                        <Input
                          id="cog-gwa"
                          type="number"
                          step="0.01"
                          value={cogDetails.gwa}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              gwa: e.target.value,
                            })
                          }
                          placeholder="e.g., 1.25"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cog-totalUnits">Total Units *</Label>
                        <Input
                          id="cog-totalUnits"
                          type="number"
                          value={cogDetails.totalUnits}
                          onChange={(e) =>
                            setCogDetails({
                              ...cogDetails,
                              totalUnits: e.target.value,
                            })
                          }
                          placeholder="Enter total units"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Certificate of Registration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-orange-500" />
                  Certificate of Registration (COR)
                </CardTitle>
                <CardDescription>
                  Upload and enter details for your Certificate of Registration
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* COR File Upload */}
                  <div className="space-y-2">
                    <Label>Upload Certificate of Registration *</Label>
                    <FileUploadZone
                      uploadedFile={certificateOfRegistration}
                      isDragActive={isCorDragActive}
                      getRootProps={getCorRootProps}
                      getInputProps={getCorInputProps}
                      label=""
                      onRemove={() => {
                        setCertificateOfRegistration(null);
                        toast.info("Certificate of Registration removed");
                      }}
                    />
                    {certificateOfRegistration && (
                      <div className="flex items-center text-sm text-green-600">
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        {certificateOfRegistration.name} (
                        {(certificateOfRegistration.size / 1024 / 1024).toFixed(
                          2
                        )}{" "}
                        MB)
                      </div>
                    )}
                  </div>

                  {/* COR Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">COR Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="cor-school">School *</Label>
                        <Input
                          id="cor-school"
                          value={corDetails.school}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              school: e.target.value,
                            })
                          }
                          placeholder="Enter school name"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cor-schoolYear">School Year *</Label>
                        <Input
                          id="cor-schoolYear"
                          value={corDetails.schoolYear}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              schoolYear: e.target.value,
                            })
                          }
                          placeholder="e.g., 2024-2025"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cor-semester">Semester *</Label>
                        <Input
                          id="cor-semester"
                          value={corDetails.semester}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              semester: e.target.value,
                            })
                          }
                          placeholder="e.g., 1st Semester, 2nd Semester"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cor-course">Course *</Label>
                        <Input
                          id="cor-course"
                          value={corDetails.course}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              course: e.target.value,
                            })
                          }
                          placeholder="Enter course"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cor-name">Name *</Label>
                        <Input
                          id="cor-name"
                          value={corDetails.name}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              name: e.target.value,
                            })
                          }
                          placeholder="Enter name on certificate"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cor-totalUnits">Total Units *</Label>
                        <Input
                          id="cor-totalUnits"
                          type="number"
                          value={corDetails.totalUnits}
                          onChange={(e) =>
                            setCorDetails({
                              ...corDetails,
                              totalUnits: e.target.value,
                            })
                          }
                          placeholder="Enter total units"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Submit Button */}
            <div className="flex justify-end gap-4">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-orange-500 hover:bg-orange-600"
              >
                {isSubmitting ? "Submitting..." : "Submit Test Application"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
