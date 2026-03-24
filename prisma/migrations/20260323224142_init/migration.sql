-- CreateTable
CREATE TABLE "Diagnosis" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inputHash" TEXT NOT NULL,
    "inputLength" INTEGER NOT NULL,
    "detectedFramework" TEXT,
    "failureStage" TEXT NOT NULL,
    "failureType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "rootCause" TEXT NOT NULL,
    "fixSuggestions" TEXT NOT NULL,
    "relatedFailures" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "rawResponse" TEXT NOT NULL,

    CONSTRAINT "Diagnosis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "id" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Diagnosis_failureStage_idx" ON "Diagnosis"("failureStage");

-- CreateIndex
CREATE INDEX "Diagnosis_failureType_idx" ON "Diagnosis"("failureType");

-- CreateIndex
CREATE INDEX "Diagnosis_severity_idx" ON "Diagnosis"("severity");

-- CreateIndex
CREATE INDEX "Diagnosis_createdAt_idx" ON "Diagnosis"("createdAt");

-- CreateIndex
CREATE INDEX "RateLimit_ip_windowStart_idx" ON "RateLimit"("ip", "windowStart");
