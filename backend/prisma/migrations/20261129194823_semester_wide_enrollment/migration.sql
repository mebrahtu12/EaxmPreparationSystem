/*
  Warnings:

  - You are about to drop the column `courseId` on the `CourseEnrollment` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,programId,academicYearId,semester]` on the table `CourseEnrollment` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `academicYearId` to the `CourseEnrollment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `programId` to the `CourseEnrollment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `semester` to the `CourseEnrollment` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "CourseEnrollment" DROP CONSTRAINT "CourseEnrollment_courseId_fkey";

-- DropIndex
DROP INDEX "CourseEnrollment_courseId_idx";

-- DropIndex
DROP INDEX "CourseEnrollment_userId_courseId_key";

-- AlterTable
ALTER TABLE "CourseEnrollment" DROP COLUMN "courseId",
ADD COLUMN     "academicYearId" TEXT NOT NULL,
ADD COLUMN     "notificationsEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "programId" TEXT NOT NULL,
ADD COLUMN     "semester" "Semester" NOT NULL;

-- CreateIndex
CREATE INDEX "CourseEnrollment_programId_academicYearId_semester_idx" ON "CourseEnrollment"("programId", "academicYearId", "semester");

-- CreateIndex
CREATE UNIQUE INDEX "CourseEnrollment_userId_programId_academicYearId_semester_key" ON "CourseEnrollment"("userId", "programId", "academicYearId", "semester");

-- CreateIndex
CREATE INDEX "ProgramCourse_programId_academicYearId_semester_idx" ON "ProgramCourse"("programId", "academicYearId", "semester");

-- AddForeignKey
ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseEnrollment" ADD CONSTRAINT "CourseEnrollment_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;
