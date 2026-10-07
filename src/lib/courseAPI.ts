// Dynamic API base URL: defaults to production backend on cloud or localhost on dev
const getApiBaseUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL;
    }
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        return 'https://coching-center-backend.vercel.app/api';
    }
    return 'http://localhost:5000/api';
};

export const courseAPI = {
    // Public endpoints
    getAllCourses: async (category: string | null = null) => {
        const baseUrl = getApiBaseUrl();
        try {
            const url = new URL(`${baseUrl}/courses`);
            if (category) url.searchParams.append('category', category);

            const res = await fetch(url.toString());
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data?.courses) && data.courses.length > 0) {
                    return data;
                }
            }
        } catch (err) {
            console.warn('Backend courses fetch failed, trying internal /api/courses fallback:', err);
        }

        // Graceful fallback to internal Next.js /api/courses
        try {
            const fallbackUrl = category ? `/api/courses?category=${encodeURIComponent(category)}` : '/api/courses';
            const fallbackRes = await fetch(fallbackUrl);
            if (fallbackRes.ok) {
                const coursesData = await fallbackRes.json();
                return { success: true, courses: Array.isArray(coursesData) ? coursesData : (coursesData.courses || []) };
            }
        } catch (fallbackErr) {
            console.error('Fallback /api/courses also failed:', fallbackErr);
        }

        throw new Error('Failed to fetch courses');
    },

    getCourseBySlug: async (slug: string) => {
        const baseUrl = getApiBaseUrl();
        try {
            const res = await fetch(`${baseUrl}/courses/${slug}`);
            if (res.ok) {
                const data = await res.json();
                if (data?.course || data?.title) return data;
            }
        } catch (err) {
            console.warn('Backend course slug fetch failed, trying internal fallback:', err);
        }

        try {
            const fallbackRes = await fetch(`/api/courses/${slug}`);
            if (fallbackRes.ok) {
                const courseData = await fallbackRes.json();
                return { success: true, course: courseData };
            }
        } catch (fallbackErr) {
            console.error('Fallback /api/courses/[slug] failed:', fallbackErr);
        }

        throw new Error('Course not found');
    },

    // Student endpoints
    requestCourseAccess: async (courseSlug: string, token: string, message: string = '') => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/${courseSlug}/request-access`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ requestMessage: message }),
        });
        if (!res.ok) throw new Error('Failed to request access');
        return res.json();
    },

    // Admin endpoints
    createCourse: async (courseData: any, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(courseData),
        });
        if (!res.ok) throw new Error('Failed to create course');
        return res.json();
    },

    updateCourse: async (courseId: string, courseData: any, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/${courseId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(courseData),
        });
        if (!res.ok) throw new Error('Failed to update course');
        return res.json();
    },

    deleteCourse: async (courseId: string, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/${courseId}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        if (!res.ok) throw new Error('Failed to delete course');
        return res.json();
    },

    getPendingRequests: async (token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/requests`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        if (!res.ok) throw new Error('Failed to fetch requests');
        return res.json();
    },

    // Access management
    getAccessRecords: async (token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/accesses`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch access records');
        return res.json();
    },

    updateAccess: async (accessId: string, data: any, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/access/${accessId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Failed to update access');
        return res.json();
    },

    blockAccess: async (accessId: string, blocked: boolean, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/access/${accessId}/block`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ blocked }),
        });
        if (!res.ok) throw new Error('Failed to block/unblock access');
        return res.json();
    },

    deleteAccess: async (accessId: string, token: string) => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/access/${accessId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to delete access');
        return res.json();
    },

    approveCourseAccess: async (requestId: string, token: string, message: string = '', accessPages: number = 0, expiresAt?: string) => {
        const baseUrl = getApiBaseUrl();
        const body: any = { responseMessage: message, accessPages };
        if (expiresAt) body.expiresAt = expiresAt;
        const res = await fetch(`${baseUrl}/courses/admin/requests/${requestId}/approve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Failed to approve access');
        return res.json();
    },

    rejectCourseAccess: async (requestId: string, token: string, message: string = '') => {
        const baseUrl = getApiBaseUrl();
        const res = await fetch(`${baseUrl}/courses/admin/requests/${requestId}/reject`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ responseMessage: message }),
        });
        if (!res.ok) throw new Error('Failed to reject access');
        return res.json();
    },
};
