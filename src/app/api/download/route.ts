import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const url = searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
  }

  try {
    // Decode the URL in case it's double-encoded
    const decodedUrl = decodeURIComponent(url);
    
    // Validate URL
    let validUrl: URL;
    try {
      validUrl = new URL(decodedUrl);
    } catch (urlError) {
      console.error('Invalid URL:', decodedUrl, urlError);
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    // Fetch the file from the external URL
    const response = await fetch(decodedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': '*/*',
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error('Fetch failed:', response.status, response.statusText);
      return NextResponse.json(
        { error: `Failed to fetch file: ${response.status} ${response.statusText}` },
        { status: response.status }
      );
    }

    // Get the file content
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Get filename from URL
    const urlPath = validUrl.pathname;
    const filename = urlPath.split('/').pop() || 'download';
    
    // Sanitize filename
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

    // Get content type from response or blob
    const contentType = response.headers.get('content-type') || blob.type || 'application/octet-stream';

    // Return the file with proper headers
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${sanitizedFilename}"`,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error: any) {
    console.error('Download proxy error:', error);
    const errorMessage = error?.message || 'Unknown error';
    const errorStatus = error?.name === 'AbortError' ? 408 : 500;
    
    return NextResponse.json(
      { error: `Failed to download file: ${errorMessage}` },
      { status: errorStatus }
    );
  }
}

