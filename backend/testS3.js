const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand
} = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: process.env.AWS_REGION
});

async function testS3() {
  try {
    const bucket = process.env.S3_BUCKET_NAME;

    if (!bucket || !process.env.AWS_REGION) {
      throw new Error("Missing AWS configuration.");
    }

    const key = "reports/pocketflow-test.csv";

    const csv = [
      "Description,Category,Amount",
      "Dominos Pizza,Food,450",
      "Uber Ride,Travel,250",
      "Monthly Salary,Salary,50000"
    ].join("\n");

    console.log("Connecting to AWS S3...");

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: csv,
        ContentType: "text/csv"
      })
    );

    console.log("File uploaded successfully!");

    const response = await s3.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key
      })
    );

    const content = await response.Body.transformToString();

    if (content !== csv) {
      throw new Error("Downloaded file does not match.");
    }

    console.log("File downloaded successfully!");
    console.log("File contents verified!");
    console.log("PocketFlow S3 integration successful!");
  } catch (error) {
    console.error("Error:", error.name);
    console.error("Message:", error.message);
    process.exitCode = 1;
  }
}

testS3();