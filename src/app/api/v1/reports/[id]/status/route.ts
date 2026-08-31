import { NextRequest, NextResponse } from 'next/server';
import { updateReportStatus } from '@/services/report';

export const runtime = 'nodejs';

/**
 * PATCH /api/v1/reports/[id]/status
 * Body: { status: string }
 * Updates a report's status.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!status || typeof status !== 'string') {
      return NextResponse.json(
        { error: 'Status is required and must be a string' },
        { status: 400 },
      );
    }

    const validStatuses = ['open', 'under_review', 'confirmed', 'dismissed'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 },
      );
    }

    const report = await updateReportStatus(id, status);

    return NextResponse.json({
      id: report.id,
      status: report.status,
      updatedAt: report.createdAt, // SQLite doesn't track updates, createdAt is the best proxy
    });
  } catch (error) {
    console.error('Error updating report status:', error);
    return NextResponse.json(
      { error: 'Failed to update report status' },
      { status: 500 },
    );
  }
}
