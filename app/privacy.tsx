import { useAppTheme } from '../context/ThemeContext'
import { ScrollView, Text, StyleSheet } from 'react-native'

export default function PrivacyScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Privacy Policy</Text>
      <Text style={styles.updated}>Last updated: {new Date().toLocaleDateString()}</Text>

      <Text style={styles.heading}>What We Collect</Text>
      <Text style={styles.body}>
        Account registration collects your name, email address, matriculation number, faculty,
        department, admission year and admission category. Staff registration also collects a
        phone number. Marketplace business listings may collect a business contact phone number,
        WhatsApp number and campus location. We do not currently request date of birth, home
        address or payment-card information.
      </Text>
      <Text style={styles.body}>
        When you use the platform, we process messages, encrypted message payloads, reports,
        posts, comments, group memberships, notifications, lost-and-found listings, marketplace
        listings, learning materials and timetable documents. Security audit events may include
        your account identifier, the action performed and IP address. Push notification tokens
        are stored to deliver notifications to your device.
      </Text>

      <Text style={styles.heading}>How We Use It</Text>
      <Text style={styles.body}>
        Account and academic details support authentication, academic grouping, directory access,
        timetables and campus services. Email addresses are used for verification and password
        reset messages. Phone numbers shown on marketplace listings are used by other signed-in
        users to contact the listed business. Messaging content is encrypted on the client before
        the message payload is stored by the backend.
      </Text>

      <Text style={styles.heading}>Service Providers</Text>
      <Text style={styles.body}>
        Account records and application data are stored by the FUASK Connect backend and MongoDB
        database provider. Resend receives the recipient email address, display name and one-time
        verification or password-reset code to deliver account emails. Cloudinary receives files
        and images that you upload and provides their hosted URLs. Firebase Cloud Messaging
        receives device push tokens and notification title/body text for delivery. The app does
        not currently integrate payment processors, advertising analytics or AI APIs.
      </Text>

      <Text style={styles.heading}>Data Storage & Security</Text>
      <Text style={styles.body}>
        Passwords are hashed with bcrypt before storage; plaintext passwords are not stored.
        Native app sessions and messaging keys use platform SecureStore. On web, the session token
        is kept in session-scoped browser storage and profile data is held in memory; browser
        scripts can still access session storage, so protection against cross-site scripting
        remains important. Web messaging private keys currently use browser local storage; a dedicated encrypted-key storage improvement remains a security priority. Uploaded files are hosted by
        Cloudinary. Access to private API records is controlled by backend authentication and
        role checks.
      </Text>

      <Text style={styles.heading}>Your Rights and Account Deletion</Text>
      <Text style={styles.body}>
        You can request a copy of your personal information through the designated support channel. You can delete your account from Profile using Delete Account. Deletion requires your password and explicit confirmation. It removes
        the account and associated messages, posts, comments, reports, listings, materials,
        notifications, group memberships and related records. Deletion of associated Cloudinary assets is attempted; if a provider cleanup fails or an asset cannot be resolved, the app reports that administrator cleanup is required. Backups and provider retention windows may affect
        when all copies are permanently purged.
      </Text>

      <Text style={styles.heading}>Contact</Text>
      <Text style={styles.body}>
        Questions about this policy can be directed to the FUASK Connect development team
        through the Department of Cybersecurity.
      </Text>
    </ScrollView>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  updated: { fontSize: 12, color: colors.textMuted, marginBottom: 24 },
  heading: { fontSize: 16, fontWeight: '700', color: '#1a7a3c', marginTop: 20, marginBottom: 8 },
  body: { fontSize: 14, color: colors.text, lineHeight: 21 }
  })
}
