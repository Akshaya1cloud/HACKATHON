const API = "http://localhost:4000/api";

function getToken() {
    return localStorage.getItem("token");
}
function getRole() {
    return localStorage.getItem("role");
}
function getUserId() {
    return localStorage.getItem("userId");
}

async function api(url, method = "GET", body = null) {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getToken()
        }
    };
    if (body) options.body = JSON.stringify(body);

    try {
        const res = await fetch(API + url, options);
        
        // Check if response is ok
        if (!res.ok) {
            // If unauthorized, clear token and redirect to login
            if (res.status === 401 || res.status === 403) {
                localStorage.clear();
                const role = getRole();
                if (role === "admin") {
                    window.location.href = "index.html";
                } else if (role === "driver") {
                    window.location.href = "driver.html";
                } else if (role === "student") {
                    window.location.href = "student-login.html";
                } else {
                    window.location.href = "index.html";
                }
                throw new Error("Session expired. Please login again.");
            }
            throw new Error(`API Error: ${res.status} ${res.statusText}`);
        }
        
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}

function logout() {
    localStorage.clear();
    window.location.href = "index.html";
}

// Verify user session is still valid
async function verifySession() {
    const token = getToken();
    if (!token) {
        return false;
    }
    
    try {
        // Try to verify token - if verify endpoint doesn't exist, just check token exists
        const role = getRole();
        let verifyUrl = "/auth/verify";
        
        // Try role-specific endpoints as fallback
        if (role === "admin") {
            verifyUrl = "/routes"; // Simple endpoint that requires auth
        } else if (role === "driver") {
            verifyUrl = "/drivers/" + getUserId();
        } else if (role === "student") {
            verifyUrl = "/routes/student/" + getUserId();
        }
        
        const res = await fetch(API + verifyUrl, {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });
        
        if (res.ok || res.status === 404) {
            // 404 is ok for verify endpoint if it doesn't exist
            return true;
        } else if (res.status === 401 || res.status === 403) {
            localStorage.clear();
            return false;
        } else {
            // Other errors might be ok (like 404 for user not found)
            return true;
        }
    } catch (error) {
        // If network error, assume session is valid (might be offline)
        console.log("Session verification check:", error.message);
        return true; // Allow access, API will handle auth errors
    }
}

// Get user info after login
async function getUserInfo() {
    const role = getRole();
    const userId = getUserId();
    
    if (!userId) return null;
    
    try {
        if (role === "admin") {
            return await api(`/admin/${userId}`);
        } else if (role === "driver") {
            return await api(`/drivers/${userId}`);
        } else if (role === "student") {
            return await api(`/students/${userId}`);
        }
    } catch (error) {
        console.error("Error fetching user info:", error);
        return null;
    }
}
document.addEventListener('DOMContentLoaded', () => {
  const addStopButton = document.getElementById('addStopButton');
  if (addStopButton) {
    addStopButton.addEventListener('click', () => {
      const routeId = document.querySelector('input[name="routeId"]').value;
      const stopName = document.querySelector('input[name="stopName"]').value;
      addStop(routeId, stopName);
    });
  }
});
