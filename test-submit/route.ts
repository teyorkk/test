import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { randomUUID } from "crypto";
import { logApplicationToBlockchain } from "@/lib/services/blockchain";

interface TestSubmitApplicationRequest {
  // Form data
  formData: {
    lastName: string;
    firstName: string;
    middleName?: string | null;
    dateOfBirth: string;
    placeOfBirth: string;
    age: string;
    sex: "male" | "female";
    houseNumber: string;
    purok: string;
    barangay: string;
    municipality: string;
    province: string;
    citizenship: string;
    contactNumber: string;
    religion: string;
    course: string;
    yearLevel: string;
  };

  // COG Details
  cogDetails: {
    school: string;
    schoolYear: string;
    semester: string;
    course: string;
    name: string;
    gwa: string;
    totalUnits: string;
  };

  // COR Details
  corDetails: {
    school: string;
    schoolYear: string;
    semester: string;
    course: string;
    name: string;
    totalUnits: string;
  };

  // Files as base64 strings
  cogFile?: string; // base64
  corFile?: string; // base64
  cogFileName?: string;
  corFileName?: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseServerClient();
    const body = (await request.json()) as TestSubmitApplicationRequest;

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user ID from User table
    const { data: userData, error: userError } = await supabase
      .from("User")
      .select("id")
      .eq("email", user.email)
      .single();

    if (userError || !userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userId = userData.id;

    // Get current application period
    const { data: periodData, error: periodError } = await supabase
      .from("ApplicationPeriod")
      .select("id")
      .eq("isOpen", true)
      .order("createdAt", { ascending: false })
      .limit(1)
      .single();

    if (periodError || !periodData) {
      return NextResponse.json(
        { error: "No open application period found" },
        { status: 400 }
      );
    }

    const applicationId = randomUUID();
    const now = new Date().toISOString();

    // Upload COG file to storage
    let cogFileUrl: string | null = null;
    if (body.cogFile && body.cogFileName) {
      try {
        const cogFileBuffer = Buffer.from(
          body.cogFile.replace(/^data:.*;base64,/, ""),
          "base64"
        );
        const cogFileName = `applications/${userId}/${applicationId}/cog-${Date.now()}-${
          body.cogFileName
        }`;

        const { error: cogUploadError } = await supabase.storage
          .from("documents")
          .upload(cogFileName, cogFileBuffer, {
            contentType: body.cogFileName.endsWith(".pdf")
              ? "application/pdf"
              : "image/jpeg",
            cacheControl: "3600",
            upsert: false,
          });

        if (cogUploadError) {
          console.error("COG file upload error:", cogUploadError);
        } else {
          const { data: cogUrlData } = supabase.storage
            .from("documents")
            .getPublicUrl(cogFileName);
          cogFileUrl = cogUrlData.publicUrl;
        }
      } catch (error) {
        console.error("Error processing COG file:", error);
      }
    }

    // Upload COR file to storage
    let corFileUrl: string | null = null;
    if (body.corFile && body.corFileName) {
      try {
        const corFileBuffer = Buffer.from(
          body.corFile.replace(/^data:.*;base64,/, ""),
          "base64"
        );
        const corFileName = `applications/${userId}/${applicationId}/cor-${Date.now()}-${
          body.corFileName
        }`;

        const { error: corUploadError } = await supabase.storage
          .from("documents")
          .upload(corFileName, corFileBuffer, {
            contentType: body.corFileName.endsWith(".pdf")
              ? "application/pdf"
              : "image/jpeg",
            cacheControl: "3600",
            upsert: false,
          });

        if (corUploadError) {
          console.error("COR file upload error:", corUploadError);
        } else {
          const { data: corUrlData } = supabase.storage
            .from("documents")
            .getPublicUrl(corFileName);
          corFileUrl = corUrlData.publicUrl;
        }
      } catch (error) {
        console.error("Error processing COR file:", error);
      }
    }

    // Create Application record
    const { error: appError } = await supabase.from("Application").insert({
      id: applicationId,
      userId: userId,
      applicationPeriodId: periodData.id,
      status: "PENDING",
      applicationType: "NEW",
      applicationDetails: {
        personalInfo: {
          lastName: body.formData.lastName,
          firstName: body.formData.firstName,
          middleName: body.formData.middleName,
          dateOfBirth: body.formData.dateOfBirth,
          placeOfBirth: body.formData.placeOfBirth,
          age: body.formData.age,
          sex: body.formData.sex,
          houseNumber: body.formData.houseNumber,
          purok: body.formData.purok,
          barangay: body.formData.barangay,
          municipality: body.formData.municipality,
          province: body.formData.province,
          citizenship: body.formData.citizenship,
          contactNumber: body.formData.contactNumber,
          religion: body.formData.religion,
          course: body.formData.course,
          yearLevel: body.formData.yearLevel,
        },
      },
      createdAt: now,
      updatedAt: now,
    });

    if (appError) {
      console.error("Application creation error:", appError);
      return NextResponse.json(
        { error: "Failed to create application" },
        { status: 500 }
      );
    }

    // Create CertificateOfGrades record
    if (body.cogDetails) {
      const cogId = randomUUID();
      const { error: cogError } = await supabase
        .from("CertificateOfGrades")
        .insert({
          id: cogId,
          applicationId: applicationId,
          school: body.cogDetails.school || "",
          schoolYear: body.cogDetails.schoolYear || "",
          semester: body.cogDetails.semester || "",
          course: body.cogDetails.course || "",
          name: body.cogDetails.name || "",
          gwa: parseFloat(body.cogDetails.gwa) || 0,
          totalUnits: parseInt(body.cogDetails.totalUnits) || 0,
          subjects: [], // Empty array for test - no subjects extracted
          fileUrl: cogFileUrl,
        });

      if (cogError) {
        console.error("CertificateOfGrades creation error:", cogError);
      }
    }

    // Create CertificateOfRegistration record
    if (body.corDetails) {
      const corId = randomUUID();
      const { error: corError } = await supabase
        .from("CertificateOfRegistration")
        .insert({
          id: corId,
          applicationId: applicationId,
          school: body.corDetails.school || "",
          schoolYear: body.corDetails.schoolYear || "",
          semester: body.corDetails.semester || "",
          course: body.corDetails.course || "",
          name: body.corDetails.name || "",
          totalUnits: parseInt(body.corDetails.totalUnits) || 0,
          fileUrl: corFileUrl,
        });

      if (corError) {
        console.error("CertificateOfRegistration creation error:", corError);
      }
    }

    // Log application to blockchain
    let transactionHash: string | null = null;
    try {
      transactionHash = await logApplicationToBlockchain(applicationId, userId);

      // Create BlockchainRecord entry if transaction was successful
      if (transactionHash) {
        const blockchainRecordId = randomUUID();
        const { error: blockchainError } = await supabase
          .from("BlockchainRecord")
          .insert({
            id: blockchainRecordId,
            recordType: "APPLICATION",
            transactionHash: transactionHash,
            applicationId: applicationId,
            userId: userId,
            timestamp: now,
          });

        if (blockchainError) {
          console.error("BlockchainRecord creation error:", blockchainError);
          // Don't fail the request if blockchain record creation fails
        }
      }
    } catch (error) {
      // Log error but don't fail the application submission
      console.error("Blockchain logging error:", error);
    }

    return NextResponse.json({
      success: true,
      applicationId: applicationId,
      transactionHash: transactionHash,
      message: "Test application submitted successfully",
    });
  } catch (error) {
    console.error("Test application submission error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to submit test application: ${errorMessage}` },
      { status: 500 }
    );
  }
}
