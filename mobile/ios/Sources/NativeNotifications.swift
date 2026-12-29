import UIKit
import UserNotifications
import Foundation
extension Notification.Name {
    static let buildzyPairCode = Notification.Name("buildzyPairCode")
    static let buildzyPairError = Notification.Name("buildzyPairError")
}
final class NativeNotifications: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    static func requestPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert,.sound,.badge]) { allowed, error in
            DispatchQueue.main.async {
                if allowed && error == nil { UIApplication.shared.registerForRemoteNotifications() }
                else { NotificationCenter.default.post(name: .buildzyPairError, object: "Notification permission not granted.") }
            }
        }
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .buildzyPairError, object: "Device registration unavailable. Check APNs signing and capability.")
    }
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        let value = token.map { String(format: "%02x", $0) }.joined()
        let environment = Bundle.main.object(forInfoDictionaryKey:"BUILDZY_ENVIRONMENT") as? String ?? ""
        let role = Bundle.main.object(forInfoDictionaryKey:"BUILDZY_ROLE") as? String ?? ""
        let approved = ["dev":"https://storeengine-dev-web.pages.dev","qa":"https://storeengine-qa-web.pages.dev","production":"https://storeenginepk.pages.dev"]
        guard let origin = approved[environment], ["merchant","customer"].contains(role), let url = URL(string: origin+"/api/mobile-pair") else { NotificationCenter.default.post(name:.buildzyPairError,object:"Invalid app configuration.");return }
        var request = URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:15)
        request.httpMethod="POST";request.setValue("application/json",forHTTPHeaderField:"Content-Type");request.setValue("portal",forHTTPHeaderField:"X-NW-Request")
        request.httpBody=try? JSONSerialization.data(withJSONObject:["platform":"ios","role":role,"token":value])
        let delegate=NoRedirect()
        let session=URLSession(configuration:.ephemeral,delegate:delegate,delegateQueue:nil)
        session.dataTask(with:request) { data,response,error in
            defer{session.finishTasksAndInvalidate()}
            let code: String? = {
                guard error == nil,(response as? HTTPURLResponse)?.statusCode==200,let data=data,data.count<4096,let result=(try? JSONSerialization.jsonObject(with:data)) as? [String:Any],let code=result["code"] as? String,code.range(of:"^[a-f0-9]{32}$",options:.regularExpression) != nil else{return nil}
                return code
            }()
            DispatchQueue.main.async { if let code=code{NotificationCenter.default.post(name:.buildzyPairCode,object:code)}else{NotificationCenter.default.post(name:.buildzyPairError,object:"Pairing unavailable. Check provider configuration and connection.")} }
        }.resume()
    }
    func userNotificationCenter(_ center:UNUserNotificationCenter,willPresent notification:UNNotification,withCompletionHandler completionHandler:@escaping(UNNotificationPresentationOptions)->Void){completionHandler([.banner,.sound])}
}
private final class NoRedirect:NSObject,URLSessionTaskDelegate {
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping(URLRequest?)->Void){completionHandler(nil)}
}
